from langgraph import StateGraph, END
from langchain.schema import BaseMessage, HumanMessage, AIMessage
from langchain_openai import ChatOpenAI
from typing import TypedDict, List, Dict, Any
from datetime import datetime, timedelta
import json
from sqlalchemy.orm import Session
from main import SessionLocal, Assignment, Course, User, AIRecommendation

class AgentState(TypedDict):
    messages: List[BaseMessage]
    user_id: int
    assignments: List[Dict]
    courses: List[Dict]
    current_workload: Dict
    recommendations: List[Dict]
    context: Dict

class StudentAIAgent:
    def __init__(self):
        self.llm = ChatOpenAI(model="gpt-4", temperature=0.1)
        self.workflow = self._create_workflow()
    
    def _create_workflow(self):
        workflow = StateGraph(AgentState)
        
        # Add nodes
        workflow.add_node("analyze_workload", self.analyze_workload)
        workflow.add_node("prioritize_tasks", self.prioritize_tasks)
        workflow.add_node("schedule_optimizer", self.schedule_optimizer)
        workflow.add_node("generate_recommendations", self.generate_recommendations)
        workflow.add_node("send_notifications", self.send_notifications)
        
        # Add edges
        workflow.add_edge("analyze_workload", "prioritize_tasks")
        workflow.add_edge("prioritize_tasks", "schedule_optimizer")
        workflow.add_edge("schedule_optimizer", "generate_recommendations")
        workflow.add_edge("generate_recommendations", "send_notifications")
        workflow.add_edge("send_notifications", END)
        
        # Set entry point
        workflow.set_entry_point("analyze_workload")
        
        return workflow.compile()
    
    def analyze_workload(self, state: AgentState) -> AgentState:
        """Analyze current academic workload and stress levels"""
        db = SessionLocal()
        try:
            user_id = state["user_id"]
            
            # Get all pending assignments
            assignments = db.query(Assignment).filter(
                Assignment.user_id == user_id,
                Assignment.status != "completed"
            ).all()
            
            # Calculate workload metrics
            total_hours = sum(a.estimated_hours for a in assignments if a.estimated_hours)
            urgent_count = len([a for a in assignments if a.priority == "urgent"])
            overdue_count = len([a for a in assignments if a.due_date < datetime.utcnow()])
            
            workload_analysis = {
                "total_pending_hours": total_hours,
                "urgent_assignments": urgent_count,
                "overdue_assignments": overdue_count,
                "stress_level": self._calculate_stress_level(total_hours, urgent_count, overdue_count),
                "assignments": [
                    {
                        "id": a.id,
                        "title": a.title,
                        "due_date": a.due_date.isoformat(),
                        "priority": a.priority,
                        "estimated_hours": a.estimated_hours,
                        "course_name": a.course.name if a.course else "Unknown"
                    } for a in assignments
                ]
            }
            
            state["current_workload"] = workload_analysis
            state["assignments"] = workload_analysis["assignments"]
            
            return state
        finally:
            db.close()
    
    def prioritize_tasks(self, state: AgentState) -> AgentState:
        """Use AI to intelligently prioritize assignments"""
        assignments = state["assignments"]
        workload = state["current_workload"]
        
        prompt = f"""
        As an AI academic advisor, analyze these assignments and re-prioritize them based on:
        1. Due dates and urgency
        2. Estimated time required
        3. Course importance
        4. Current stress level: {workload['stress_level']}
        
        Assignments: {json.dumps(assignments, indent=2)}
        
        Provide a prioritized list with reasoning for each priority change.
        Return as JSON with format: {{"prioritized_assignments": [...]}}
        """
        
        response = self.llm.invoke([HumanMessage(content=prompt)])
        
        try:
            priority_result = json.loads(response.content)
            state["prioritized_assignments"] = priority_result.get("prioritized_assignments", assignments)
        except:
            state["prioritized_assignments"] = assignments
        
        return state
    
    def schedule_optimizer(self, state: AgentState) -> AgentState:
        """Generate optimal study schedule recommendations"""
        assignments = state.get("prioritized_assignments", [])
        workload = state["current_workload"]
        
        prompt = f"""
        Create an optimal study schedule for the next 7 days based on:
        - Prioritized assignments: {json.dumps(assignments[:5], indent=2)}
        - Current stress level: {workload['stress_level']}
        - Total pending hours: {workload['total_pending_hours']}
        
        Consider:
        1. Pomodoro technique (25-min focused sessions)
        2. Spaced repetition for better retention
        3. Break times to prevent burnout
        4. Peak productivity hours (typically 9-11 AM, 2-4 PM)
        
        Return as JSON: {{"schedule_recommendations": [...]}}
        """
        
        response = self.llm.invoke([HumanMessage(content=prompt)])
        
        try:
            schedule_result = json.loads(response.content)
            state["schedule_recommendations"] = schedule_result.get("schedule_recommendations", [])
        except:
            state["schedule_recommendations"] = []
        
        return state
    
    def generate_recommendations(self, state: AgentState) -> AgentState:
        """Generate personalized AI recommendations"""
        workload = state["current_workload"]
        assignments = state.get("prioritized_assignments", [])
        
        recommendations = []
        
        # Stress-based recommendations
        if workload["stress_level"] == "high":
            recommendations.append({
                "type": "stress_management",
                "title": "Take a Break",
                "content": "Your workload is high. Consider taking a 15-minute break every hour and ensure you get adequate sleep.",
                "priority": "high"
            })
        
        # Deadline-based recommendations
        urgent_assignments = [a for a in assignments if a.get("priority") == "urgent"]
        if urgent_assignments:
            recommendations.append({
                "type": "deadline_alert",
                "title": "Urgent Assignments",
                "content": f"You have {len(urgent_assignments)} urgent assignments. Focus on these first.",
                "priority": "urgent"
            })
        
        # Study optimization
        if workload["total_pending_hours"] > 20:
            recommendations.append({
                "type": "study_optimization",
                "title": "Break Down Large Tasks",
                "content": "Consider breaking down large assignments into smaller, manageable chunks of 2-3 hours each.",
                "priority": "medium"
            })
        
        state["recommendations"] = recommendations
        return state
    
    def send_notifications(self, state: AgentState) -> AgentState:
        """Store recommendations in database for user notifications"""
        db = SessionLocal()
        try:
            user_id = state["user_id"]
            recommendations = state.get("recommendations", [])
            
            for rec in recommendations:
                db_rec = AIRecommendation(
                    user_id=user_id,
                    recommendation_type=rec["type"],
                    content=f"{rec['title']}: {rec['content']}"
                )
                db.add(db_rec)
            
            db.commit()
            return state
        finally:
            db.close()
    
    def _calculate_stress_level(self, total_hours: float, urgent_count: int, overdue_count: int) -> str:
        """Calculate stress level based on workload metrics"""
        stress_score = 0
        
        if total_hours > 30:
            stress_score += 3
        elif total_hours > 20:
            stress_score += 2
        elif total_hours > 10:
            stress_score += 1
        
        stress_score += urgent_count * 2
        stress_score += overdue_count * 3
        
        if stress_score >= 8:
            return "high"
        elif stress_score >= 4:
            return "medium"
        else:
            return "low"
    
    def run_analysis(self, user_id: int) -> Dict:
        """Run the complete AI analysis workflow"""
        initial_state = {
            "messages": [],
            "user_id": user_id,
            "assignments": [],
            "courses": [],
            "current_workload": {},
            "recommendations": [],
            "context": {}
        }
        
        result = self.workflow.invoke(initial_state)
        return result

# Global agent instance
student_agent = StudentAIAgent()
