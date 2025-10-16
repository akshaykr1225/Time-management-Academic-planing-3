from typing import Dict, List, Any, Optional
from datetime import datetime, timedelta
import asyncio
import json
from sqlalchemy.orm import Session
from langchain.schema import BaseMessage, HumanMessage, AIMessage, SystemMessage
from langchain_openai import ChatOpenAI
from ..main import SessionLocal, User, Assignment, Course, Schedule, AIRecommendation
from ..workflows import academic_advisor, schedule_optimizer

class StudentAIAssistant:
    """
    Core AI Agent that orchestrates all student assistance functionality
    """
    
    def __init__(self):
        self.llm = ChatOpenAI(model="gpt-4", temperature=0.3)
        self.conversation_memory = {}  # Store conversation history per user
        self.active_sessions = {}  # Track active user sessions
        
        # Agent capabilities
        self.capabilities = {
            "academic_analysis": "Analyze workload, stress, and academic performance",
            "schedule_optimization": "Create optimal study schedules",
            "assignment_prioritization": "Intelligently prioritize tasks",
            "deadline_management": "Track and manage deadlines",
            "stress_monitoring": "Monitor and provide stress management advice",
            "productivity_coaching": "Provide productivity tips and techniques",
            "calendar_integration": "Sync with external calendars",
            "proactive_recommendations": "Generate proactive suggestions"
        }
    
    async def process_user_request(self, user_id: int, message: str, context: Dict = None) -> Dict[str, Any]:
        """
        Main entry point for processing user requests
        """
        try:
            # Initialize or get user session
            session = self._get_or_create_session(user_id)
            
            # Analyze user intent
            intent = await self._analyze_intent(message, context or {})
            
            # Route to appropriate handler
            response = await self._route_request(user_id, intent, message, context)
            
            # Update conversation memory
            self._update_conversation_memory(user_id, message, response)
            
            return {
                "success": True,
                "response": response,
                "intent": intent,
                "timestamp": datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            return {
                "success": False,
                "error": str(e),
                "timestamp": datetime.utcnow().isoformat()
            }
    
    async def _analyze_intent(self, message: str, context: Dict) -> Dict[str, Any]:
        """
        Analyze user message to determine intent and extract parameters
        """
        intent_prompt = f"""
        Analyze this student message and determine the intent and extract relevant parameters.
        
        Message: "{message}"
        Context: {json.dumps(context, indent=2)}
        
        Available intents:
        - schedule_help: User wants help with scheduling or time management
        - assignment_help: User needs help with assignments or prioritization
        - stress_management: User is feeling overwhelmed or stressed
        - deadline_reminder: User wants deadline tracking or reminders
        - academic_analysis: User wants analysis of their academic performance
        - general_chat: General conversation or questions
        - calendar_sync: User wants to sync or manage calendar
        - productivity_tips: User wants productivity advice
        
        Return JSON with:
        {{
            "primary_intent": "intent_name",
            "confidence": 0.0-1.0,
            "parameters": {{}},
            "urgency": "low|medium|high|critical",
            "requires_data": true/false
        }}
        """
        
        response = await self.llm.ainvoke([HumanMessage(content=intent_prompt)])
        
        try:
            intent_data = json.loads(response.content)
            return intent_data
        except:
            # Fallback intent analysis
            return {
                "primary_intent": "general_chat",
                "confidence": 0.5,
                "parameters": {},
                "urgency": "low",
                "requires_data": False
            }
    
    async def _route_request(self, user_id: int, intent: Dict, message: str, context: Dict) -> Dict[str, Any]:
        """
        Route request to appropriate handler based on intent
        """
        intent_name = intent.get("primary_intent", "general_chat")
        
        if intent_name == "schedule_help":
            return await self._handle_schedule_request(user_id, intent, message)
        elif intent_name == "assignment_help":
            return await self._handle_assignment_request(user_id, intent, message)
        elif intent_name == "stress_management":
            return await self._handle_stress_request(user_id, intent, message)
        elif intent_name == "deadline_reminder":
            return await self._handle_deadline_request(user_id, intent, message)
        elif intent_name == "academic_analysis":
            return await self._handle_analysis_request(user_id, intent, message)
        elif intent_name == "calendar_sync":
            return await self._handle_calendar_request(user_id, intent, message)
        elif intent_name == "productivity_tips":
            return await self._handle_productivity_request(user_id, intent, message)
        else:
            return await self._handle_general_chat(user_id, intent, message)
    
    async def _handle_schedule_request(self, user_id: int, intent: Dict, message: str) -> Dict[str, Any]:
        """
        Handle schedule-related requests
        """
        # Determine time range for scheduling
        start_date = datetime.utcnow().isoformat()
        end_date = (datetime.utcnow() + timedelta(days=7)).isoformat()
        
        # Run schedule optimization
        schedule_result = schedule_optimizer.optimize_schedule(user_id, start_date, end_date)
        
        # Generate user-friendly response
        final_schedule = schedule_result.get("optimized_schedule", {}).get("final", {})
        
        if final_schedule:
            daily_schedules = final_schedule.get("daily_schedules", {})
            summary = final_schedule.get("summary", {})
            
            response_text = f"""
            I've created an optimized study schedule for you! Here's what I found:
            
            📊 **Schedule Summary:**
            - Total study hours: {summary.get('total_study_hours', 0):.1f} hours
            - Assignments covered: {summary.get('assignments_covered', 0)}
            - Average daily commitment: {summary.get('average_daily_hours', 0):.1f} hours
            
            📅 **This Week's Schedule:**
            """
            
            for date, sessions in list(daily_schedules.items())[:3]:  # Show first 3 days
                response_text += f"\n**{date}:**\n"
                for session in sessions:
                    response_text += f"  • {session['time']}: {session['assignment']} ({session['duration']})\n"
            
            response_text += f"\n💡 **Success Tips:**\n"
            for tip in final_schedule.get("success_tips", [])[:3]:
                response_text += f"  • {tip}\n"
            
            return {
                "type": "schedule_optimization",
                "message": response_text,
                "data": final_schedule,
                "action_items": [
                    "Review your optimized schedule",
                    "Block time in your calendar",
                    "Set up study environment"
                ]
            }
        else:
            return {
                "type": "schedule_optimization",
                "message": "I had trouble creating your schedule. Let me gather more information about your current commitments and try again.",
                "data": {},
                "action_items": ["Please add your current schedule and assignments"]
            }
    
    async def _handle_assignment_request(self, user_id: int, intent: Dict, message: str) -> Dict[str, Any]:
        """
        Handle assignment-related requests
        """
        # Run academic analysis
        analysis_result = academic_advisor.run_complete_analysis(user_id)
        
        priority_matrix = analysis_result.get("priority_matrix", [])
        recommendations = analysis_result.get("recommendations", [])
        
        if priority_matrix:
            response_text = "I've analyzed your assignments and created a priority matrix:\n\n"
            response_text += "🎯 **Top Priorities:**\n"
            
            for i, item in enumerate(priority_matrix[:5]):
                assignment = item.get("assignment", {})
                response_text += f"{i+1}. **{assignment.get('title', 'Unknown')}**\n"
                response_text += f"   Due: {assignment.get('due_date', 'Unknown')}\n"
                response_text += f"   Reason: {item.get('reasoning', 'High priority')}\n\n"
            
            if recommendations:
                response_text += "💡 **AI Recommendations:**\n"
                for rec in recommendations[:3]:
                    response_text += f"  • {rec.get('title', 'Recommendation')}: {rec.get('content', '')}\n"
            
            return {
                "type": "assignment_prioritization",
                "message": response_text,
                "data": {
                    "priority_matrix": priority_matrix,
                    "recommendations": recommendations
                },
                "action_items": [
                    f"Start with: {priority_matrix[0].get('assignment', {}).get('title', 'Top priority assignment')}",
                    "Review all priority rankings",
                    "Set up focused work sessions"
                ]
            }
        else:
            return {
                "type": "assignment_prioritization",
                "message": "I don't see any pending assignments in your account. Would you like to add some assignments so I can help you prioritize them?",
                "data": {},
                "action_items": ["Add your current assignments"]
            }
    
    async def _handle_stress_request(self, user_id: int, intent: Dict, message: str) -> Dict[str, Any]:
        """
        Handle stress management requests
        """
        # Run stress analysis
        analysis_result = academic_advisor.run_complete_analysis(user_id)
        stress_indicators = analysis_result.get("stress_indicators", {})
        
        stress_level = stress_indicators.get("stress_level", "unknown")
        stress_score = stress_indicators.get("total_stress_score", 0)
        
        # Generate personalized stress management advice
        stress_prompt = f"""
        Provide personalized stress management advice for a student with:
        - Stress level: {stress_level}
        - Stress score: {stress_score}/20
        - User message: "{message}"
        
        Provide practical, actionable advice that's empathetic and supportive.
        Include immediate actions and longer-term strategies.
        """
        
        advice_response = await self.llm.ainvoke([HumanMessage(content=stress_prompt)])
        
        # Immediate stress relief techniques
        immediate_techniques = [
            "Take 5 deep breaths (4 seconds in, 6 seconds out)",
            "Do a 2-minute body scan meditation",
            "Take a 10-minute walk outside",
            "Listen to calming music for 5 minutes"
        ]
        
        response_text = f"""
        I understand you're feeling stressed. Your current stress level is **{stress_level}**.
        
        🆘 **Immediate Relief (try one now):**
        """
        
        for technique in immediate_techniques[:2]:
            response_text += f"  • {technique}\n"
        
        response_text += f"\n🧠 **Personalized Advice:**\n{advice_response.content}\n"
        
        if stress_level in ["high", "critical"]:
            response_text += "\n⚠️ **Important:** Consider reaching out to your school's counseling services if stress continues."
        
        return {
            "type": "stress_management",
            "message": response_text,
            "data": {
                "stress_level": stress_level,
                "stress_score": stress_score,
                "immediate_techniques": immediate_techniques
            },
            "action_items": [
                "Try one immediate relief technique now",
                "Schedule regular breaks in your study plan",
                "Consider talking to someone you trust"
            ]
        }
    
    async def _handle_deadline_request(self, user_id: int, intent: Dict, message: str) -> Dict[str, Any]:
        """
        Handle deadline tracking and reminder requests
        """
        db = SessionLocal()
        try:
            # Get upcoming deadlines
            upcoming_assignments = db.query(Assignment).filter(
                Assignment.user_id == user_id,
                Assignment.due_date >= datetime.utcnow(),
                Assignment.status != "completed"
            ).order_by(Assignment.due_date).limit(10).all()
            
            if not upcoming_assignments:
                return {
                    "type": "deadline_tracking",
                    "message": "Great news! You don't have any upcoming deadlines. This is a perfect time to get ahead on future assignments or take a well-deserved break.",
                    "data": {},
                    "action_items": ["Enjoy your free time!", "Consider working ahead on future assignments"]
                }
            
            response_text = "📅 **Upcoming Deadlines:**\n\n"
            
            now = datetime.utcnow()
            for assignment in upcoming_assignments:
                days_until = (assignment.due_date - now).days
                hours_until = (assignment.due_date - now).total_seconds() / 3600
                
                urgency_emoji = "🔴" if hours_until < 24 else "🟡" if days_until <= 3 else "🟢"
                
                time_text = f"{int(hours_until)} hours" if hours_until < 48 else f"{days_until} days"
                
                response_text += f"{urgency_emoji} **{assignment.title}**\n"
                response_text += f"   Course: {assignment.course.name if assignment.course else 'Unknown'}\n"
                response_text += f"   Due in: {time_text}\n"
                response_text += f"   Priority: {assignment.priority}\n\n"
            
            # Add proactive suggestions
            critical_count = len([a for a in upcoming_assignments if (a.due_date - now).total_seconds() < 86400])  # 24 hours
            
            if critical_count > 0:
                response_text += f"⚠️ **Action Required:** You have {critical_count} assignment(s) due within 24 hours!"
            
            return {
                "type": "deadline_tracking",
                "message": response_text,
                "data": {
                    "upcoming_assignments": [
                        {
                            "title": a.title,
                            "course": a.course.name if a.course else "Unknown",
                            "due_date": a.due_date.isoformat(),
                            "priority": a.priority,
                            "days_until": (a.due_date - now).days
                        } for a in upcoming_assignments
                    ]
                },
                "action_items": [
                    f"Focus on: {upcoming_assignments[0].title}" if upcoming_assignments else "No immediate actions needed",
                    "Set up calendar reminders",
                    "Plan your work schedule"
                ]
            }
            
        finally:
            db.close()
    
    async def _handle_analysis_request(self, user_id: int, intent: Dict, message: str) -> Dict[str, Any]:
        """
        Handle academic analysis requests
        """
        # Run comprehensive analysis
        analysis_result = academic_advisor.run_complete_analysis(user_id)
        
        workload_analysis = analysis_result.get("workload_analysis", {})
        stress_indicators = analysis_result.get("stress_indicators", {})
        recommendations = analysis_result.get("recommendations", [])
        
        response_text = "📊 **Academic Performance Analysis:**\n\n"
        
        # Workload summary
        response_text += f"📚 **Current Workload:**\n"
        response_text += f"  • Pending assignments: {workload_analysis.get('total_assignments', 0)}\n"
        response_text += f"  • Estimated hours: {workload_analysis.get('total_estimated_hours', 0):.1f}\n"
        response_text += f"  • Overdue items: {workload_analysis.get('overdue_assignments', 0)}\n"
        response_text += f"  • Urgent items: {workload_analysis.get('urgent_assignments', 0)}\n\n"
        
        # Stress analysis
        response_text += f"🧠 **Stress Analysis:**\n"
        response_text += f"  • Stress level: {stress_indicators.get('stress_level', 'unknown').title()}\n"
        response_text += f"  • Stress score: {stress_indicators.get('total_stress_score', 0)}/20\n\n"
        
        # Course distribution
        course_dist = workload_analysis.get('course_distribution', {})
        if course_dist:
            response_text += f"📖 **Course Workload Distribution:**\n"
            for course, data in list(course_dist.items())[:3]:
                response_text += f"  • {course}: {data.get('total_hours', 0):.1f} hours ({len(data.get('assignments', []))} assignments)\n"
            response_text += "\n"
        
        # AI recommendations
        if recommendations:
            response_text += f"🤖 **AI Recommendations:**\n"
            for rec in recommendations[:3]:
                response_text += f"  • **{rec.get('title', 'Recommendation')}:** {rec.get('content', '')}\n"
        
        return {
            "type": "academic_analysis",
            "message": response_text,
            "data": {
                "workload_analysis": workload_analysis,
                "stress_indicators": stress_indicators,
                "recommendations": recommendations
            },
            "action_items": [
                "Review your workload distribution",
                "Implement stress management techniques",
                "Follow AI recommendations"
            ]
        }
    
    async def _handle_calendar_request(self, user_id: int, intent: Dict, message: str) -> Dict[str, Any]:
        """
        Handle calendar integration requests
        """
        return {
            "type": "calendar_integration",
            "message": """
            📅 **Calendar Integration Available:**
            
            I can help you sync with external calendars and manage your schedule. Here's what I can do:
            
            • **Import events** from Google Calendar, Outlook, or other calendar apps
            • **Find study time** by analyzing your existing commitments
            • **Block time** for assignments and study sessions
            • **Set reminders** for deadlines and important events
            
            To get started, you can:
            1. Upload your calendar data (ICS file)
            2. Manually add your class schedule
            3. Let me analyze your current availability
            
            What would you like to do first?
            """,
            "data": {},
            "action_items": [
                "Choose calendar integration method",
                "Add your class schedule",
                "Set up study time blocks"
            ]
        }
    
    async def _handle_productivity_request(self, user_id: int, intent: Dict, message: str) -> Dict[str, Any]:
        """
        Handle productivity tips and coaching requests
        """
        # Get user's current situation for personalized advice
        db = SessionLocal()
        try:
            assignments = db.query(Assignment).filter(
                Assignment.user_id == user_id,
                Assignment.status != "completed"
            ).count()
            
            # Generate personalized productivity advice
            productivity_prompt = f"""
            Provide personalized productivity advice for a student who:
            - Has {assignments} pending assignments
            - Asked: "{message}"
            
            Focus on practical, actionable techniques they can implement immediately.
            Include both study techniques and time management strategies.
            """
            
            advice_response = await self.llm.ainvoke([HumanMessage(content=productivity_prompt)])
            
            # Core productivity techniques
            core_techniques = [
                "🍅 **Pomodoro Technique:** 25 minutes focused work + 5 minute break",
                "🎯 **Time Blocking:** Schedule specific times for specific tasks",
                "📝 **Active Recall:** Test yourself instead of just re-reading",
                "🔄 **Spaced Repetition:** Review material at increasing intervals",
                "🚫 **Digital Minimalism:** Remove distractions during study time"
            ]
            
            response_text = "🚀 **Productivity Coaching:**\n\n"
            response_text += "**Core Techniques to Master:**\n"
            for technique in core_techniques[:3]:
                response_text += f"{technique}\n"
            
            response_text += f"\n**Personalized Advice:**\n{advice_response.content}\n"
            
            response_text += """
            💡 **Quick Wins (try today):**
            • Set up a dedicated study space
            • Use a timer for focused work sessions
            • Turn off notifications during study time
            • Take regular breaks to maintain focus
            """
            
            return {
                "type": "productivity_coaching",
                "message": response_text,
                "data": {
                    "techniques": core_techniques,
                    "personalized_advice": advice_response.content
                },
                "action_items": [
                    "Try the Pomodoro Technique today",
                    "Set up your study environment",
                    "Schedule focused work blocks"
                ]
            }
            
        finally:
            db.close()
    
    async def _handle_general_chat(self, user_id: int, intent: Dict, message: str) -> Dict[str, Any]:
        """
        Handle general conversation and questions
        """
        # Get conversation context
        conversation_history = self.conversation_memory.get(user_id, [])
        
        # Create context-aware response
        chat_prompt = f"""
        You are a helpful AI assistant for students. Respond to this message in a friendly, supportive way.
        
        Student message: "{message}"
        
        Previous conversation context: {json.dumps(conversation_history[-3:], indent=2) if conversation_history else "No previous context"}
        
        Keep your response:
        - Encouraging and supportive
        - Practical and actionable when possible
        - Brief but helpful
        - Student-focused
        """
        
        response = await self.llm.ainvoke([HumanMessage(content=chat_prompt)])
        
        return {
            "type": "general_chat",
            "message": response.content,
            "data": {},
            "action_items": []
        }
    
    def _get_or_create_session(self, user_id: int) -> Dict:
        """
        Get or create user session
        """
        if user_id not in self.active_sessions:
            self.active_sessions[user_id] = {
                "created_at": datetime.utcnow(),
                "last_activity": datetime.utcnow(),
                "interaction_count": 0,
                "preferences": {}
            }
        
        self.active_sessions[user_id]["last_activity"] = datetime.utcnow()
        self.active_sessions[user_id]["interaction_count"] += 1
        
        return self.active_sessions[user_id]
    
    def _update_conversation_memory(self, user_id: int, user_message: str, ai_response: Dict):
        """
        Update conversation memory for context
        """
        if user_id not in self.conversation_memory:
            self.conversation_memory[user_id] = []
        
        self.conversation_memory[user_id].append({
            "timestamp": datetime.utcnow().isoformat(),
            "user_message": user_message,
            "ai_response_type": ai_response.get("type", "unknown"),
            "ai_message": ai_response.get("message", "")[:200]  # Truncate for memory efficiency
        })
        
        # Keep only last 10 interactions
        if len(self.conversation_memory[user_id]) > 10:
            self.conversation_memory[user_id] = self.conversation_memory[user_id][-10:]
    
    async def run_proactive_analysis(self, user_id: int) -> Dict[str, Any]:
        """
        Run proactive analysis and generate recommendations
        """
        try:
            # Run comprehensive analysis
            analysis_result = academic_advisor.run_complete_analysis(user_id)
            
            # Store recommendations in database
            db = SessionLocal()
            try:
                recommendations = analysis_result.get("recommendations", [])
                
                for rec in recommendations:
                    db_rec = AIRecommendation(
                        user_id=user_id,
                        recommendation_type=rec.get("type", "general"),
                        content=f"{rec.get('title', 'Recommendation')}: {rec.get('content', '')}"
                    )
                    db.add(db_rec)
                
                db.commit()
                
                return {
                    "success": True,
                    "recommendations_generated": len(recommendations),
                    "analysis_result": analysis_result
                }
                
            finally:
                db.close()
                
        except Exception as e:
            return {
                "success": False,
                "error": str(e)
            }
    
    def get_user_stats(self, user_id: int) -> Dict[str, Any]:
        """
        Get user interaction statistics
        """
        session = self.active_sessions.get(user_id, {})
        conversation_history = self.conversation_memory.get(user_id, [])
        
        return {
            "session_info": session,
            "total_interactions": len(conversation_history),
            "last_interaction": conversation_history[-1] if conversation_history else None,
            "capabilities_used": list(set([
                interaction.get("ai_response_type", "unknown") 
                for interaction in conversation_history
            ]))
        }

# Global agent instance
student_ai_assistant = StudentAIAssistant()
