from langgraph import StateGraph, END
from langchain.schema import BaseMessage, HumanMessage, AIMessage
from langchain_openai import ChatOpenAI
from typing import TypedDict, List, Dict, Any, Annotated
from datetime import datetime, timedelta
import json
import operator
from sqlalchemy.orm import Session
from ..main import SessionLocal, Assignment, Course, User, AIRecommendation, Schedule

class AcademicState(TypedDict):
    messages: Annotated[List[BaseMessage], operator.add]
    user_id: int
    current_semester: str
    workload_analysis: Dict[str, Any]
    priority_matrix: List[Dict]
    schedule_optimization: Dict[str, Any]
    stress_indicators: Dict[str, Any]
    recommendations: List[Dict]
    action_plan: Dict[str, Any]

class AcademicAdvisorWorkflow:
    def __init__(self):
        self.llm = ChatOpenAI(model="gpt-4", temperature=0.2)
        self.workflow = self._build_workflow()
    
    def _build_workflow(self) -> StateGraph:
        """Build the complete academic advisor workflow"""
        workflow = StateGraph(AcademicState)
        
        # Core analysis nodes
        workflow.add_node("assess_current_situation", self.assess_current_situation)
        workflow.add_node("analyze_course_load", self.analyze_course_load)
        workflow.add_node("evaluate_deadlines", self.evaluate_deadlines)
        workflow.add_node("calculate_stress_metrics", self.calculate_stress_metrics)
        
        # Decision and optimization nodes
        workflow.add_node("prioritize_assignments", self.prioritize_assignments)
        workflow.add_node("optimize_study_schedule", self.optimize_study_schedule)
        workflow.add_node("generate_recommendations", self.generate_recommendations)
        workflow.add_node("create_action_plan", self.create_action_plan)
        
        # Conditional routing
        workflow.add_conditional_edges(
            "assess_current_situation",
            self.route_based_on_urgency,
            {
                "high_urgency": "evaluate_deadlines",
                "normal": "analyze_course_load"
            }
        )
        
        # Sequential flow
        workflow.add_edge("analyze_course_load", "evaluate_deadlines")
        workflow.add_edge("evaluate_deadlines", "calculate_stress_metrics")
        workflow.add_edge("calculate_stress_metrics", "prioritize_assignments")
        workflow.add_edge("prioritize_assignments", "optimize_study_schedule")
        workflow.add_edge("optimize_study_schedule", "generate_recommendations")
        workflow.add_edge("generate_recommendations", "create_action_plan")
        workflow.add_edge("create_action_plan", END)
        
        workflow.set_entry_point("assess_current_situation")
        return workflow.compile()
    
    def assess_current_situation(self, state: AcademicState) -> AcademicState:
        """Initial assessment of student's academic situation"""
        db = SessionLocal()
        try:
            user_id = state["user_id"]
            
            # Get current assignments and courses
            assignments = db.query(Assignment).filter(
                Assignment.user_id == user_id,
                Assignment.status != "completed"
            ).all()
            
            courses = db.query(Course).filter(Course.user_id == user_id).all()
            
            # Calculate basic metrics
            overdue_count = len([a for a in assignments if a.due_date < datetime.utcnow()])
            urgent_count = len([a for a in assignments if a.priority in ["urgent", "high"]])
            total_workload = sum(a.estimated_hours or 0 for a in assignments)
            
            situation_analysis = {
                "total_assignments": len(assignments),
                "overdue_assignments": overdue_count,
                "urgent_assignments": urgent_count,
                "total_estimated_hours": total_workload,
                "active_courses": len(courses),
                "assessment_timestamp": datetime.utcnow().isoformat()
            }
            
            state["workload_analysis"] = situation_analysis
            
            # Add assessment message
            assessment_msg = f"""
            Current Academic Situation Assessment:
            - Total pending assignments: {len(assignments)}
            - Overdue assignments: {overdue_count}
            - Urgent assignments: {urgent_count}
            - Estimated total workload: {total_workload} hours
            - Active courses: {len(courses)}
            """
            
            state["messages"].append(AIMessage(content=assessment_msg))
            return state
            
        finally:
            db.close()
    
    def analyze_course_load(self, state: AcademicState) -> AcademicState:
        """Analyze workload distribution across courses"""
        db = SessionLocal()
        try:
            user_id = state["user_id"]
            
            # Get assignments grouped by course
            assignments = db.query(Assignment).filter(
                Assignment.user_id == user_id,
                Assignment.status != "completed"
            ).all()
            
            course_workload = {}
            for assignment in assignments:
                course_name = assignment.course.name if assignment.course else "Unassigned"
                if course_name not in course_workload:
                    course_workload[course_name] = {
                        "assignments": [],
                        "total_hours": 0,
                        "urgent_count": 0,
                        "average_priority_score": 0
                    }
                
                course_workload[course_name]["assignments"].append({
                    "title": assignment.title,
                    "due_date": assignment.due_date.isoformat(),
                    "priority": assignment.priority,
                    "estimated_hours": assignment.estimated_hours or 0
                })
                
                course_workload[course_name]["total_hours"] += assignment.estimated_hours or 0
                if assignment.priority in ["urgent", "high"]:
                    course_workload[course_name]["urgent_count"] += 1
            
            # Calculate priority scores
            priority_weights = {"low": 1, "medium": 2, "high": 3, "urgent": 4}
            for course in course_workload.values():
                if course["assignments"]:
                    total_score = sum(priority_weights.get(a["priority"], 2) for a in course["assignments"])
                    course["average_priority_score"] = total_score / len(course["assignments"])
            
            state["workload_analysis"]["course_distribution"] = course_workload
            
            # Generate course load analysis message
            analysis_prompt = f"""
            Analyze this course workload distribution and identify:
            1. Which courses are most demanding
            2. Potential scheduling conflicts
            3. Courses that might need more attention
            
            Course Workload Data: {json.dumps(course_workload, indent=2)}
            
            Provide insights in a structured format.
            """
            
            response = self.llm.invoke([HumanMessage(content=analysis_prompt)])
            state["messages"].append(response)
            
            return state
            
        finally:
            db.close()
    
    def evaluate_deadlines(self, state: AcademicState) -> AcademicState:
        """Evaluate upcoming deadlines and create urgency matrix"""
        db = SessionLocal()
        try:
            user_id = state["user_id"]
            
            assignments = db.query(Assignment).filter(
                Assignment.user_id == user_id,
                Assignment.status != "completed"
            ).order_by(Assignment.due_date).all()
            
            now = datetime.utcnow()
            deadline_analysis = []
            
            for assignment in assignments:
                days_until_due = (assignment.due_date - now).days
                hours_until_due = (assignment.due_date - now).total_seconds() / 3600
                
                urgency_level = "low"
                if hours_until_due < 24:
                    urgency_level = "critical"
                elif days_until_due <= 2:
                    urgency_level = "urgent"
                elif days_until_due <= 7:
                    urgency_level = "high"
                elif days_until_due <= 14:
                    urgency_level = "medium"
                
                deadline_analysis.append({
                    "assignment_id": assignment.id,
                    "title": assignment.title,
                    "course": assignment.course.name if assignment.course else "Unknown",
                    "due_date": assignment.due_date.isoformat(),
                    "days_until_due": days_until_due,
                    "hours_until_due": round(hours_until_due, 1),
                    "current_priority": assignment.priority,
                    "calculated_urgency": urgency_level,
                    "estimated_hours": assignment.estimated_hours or 0
                })
            
            state["workload_analysis"]["deadline_matrix"] = deadline_analysis
            
            # Identify critical deadlines
            critical_deadlines = [a for a in deadline_analysis if a["calculated_urgency"] == "critical"]
            urgent_deadlines = [a for a in deadline_analysis if a["calculated_urgency"] == "urgent"]
            
            deadline_msg = f"""
            Deadline Analysis Complete:
            - Critical (< 24 hours): {len(critical_deadlines)} assignments
            - Urgent (2-3 days): {len(urgent_deadlines)} assignments
            - Upcoming this week: {len([a for a in deadline_analysis if a['days_until_due'] <= 7])} assignments
            """
            
            state["messages"].append(AIMessage(content=deadline_msg))
            return state
            
        finally:
            db.close()
    
    def calculate_stress_metrics(self, state: AcademicState) -> AcademicState:
        """Calculate comprehensive stress and workload metrics"""
        workload = state["workload_analysis"]
        
        # Stress calculation factors
        stress_factors = {
            "overdue_penalty": workload.get("overdue_assignments", 0) * 3,
            "urgent_pressure": workload.get("urgent_assignments", 0) * 2,
            "total_workload": min(workload.get("total_estimated_hours", 0) / 10, 5),  # Cap at 5
            "deadline_pressure": 0
        }
        
        # Calculate deadline pressure
        deadline_matrix = workload.get("deadline_matrix", [])
        critical_count = len([a for a in deadline_matrix if a["calculated_urgency"] == "critical"])
        urgent_count = len([a for a in deadline_matrix if a["calculated_urgency"] == "urgent"])
        
        stress_factors["deadline_pressure"] = critical_count * 4 + urgent_count * 2
        
        # Overall stress score (0-20 scale)
        total_stress = sum(stress_factors.values())
        
        # Categorize stress level
        if total_stress >= 15:
            stress_level = "critical"
        elif total_stress >= 10:
            stress_level = "high"
        elif total_stress >= 5:
            stress_level = "moderate"
        else:
            stress_level = "low"
        
        stress_metrics = {
            "stress_factors": stress_factors,
            "total_stress_score": total_stress,
            "stress_level": stress_level,
            "recommendations_needed": total_stress >= 8
        }
        
        state["stress_indicators"] = stress_metrics
        
        stress_msg = f"""
        Stress Analysis:
        - Overall stress level: {stress_level.upper()}
        - Stress score: {total_stress}/20
        - Key factors: {', '.join([f'{k}: {v}' for k, v in stress_factors.items() if v > 0])}
        """
        
        state["messages"].append(AIMessage(content=stress_msg))
        return state
    
    def prioritize_assignments(self, state: AcademicState) -> AcademicState:
        """Create intelligent priority matrix using AI"""
        workload = state["workload_analysis"]
        stress_metrics = state["stress_indicators"]
        
        deadline_matrix = workload.get("deadline_matrix", [])
        
        prioritization_prompt = f"""
        As an AI academic advisor, create an intelligent priority matrix for these assignments.
        
        Consider:
        1. Deadline urgency (critical factor)
        2. Estimated time required
        3. Course importance/credits
        4. Current stress level: {stress_metrics['stress_level']}
        5. Student's capacity and well-being
        
        Assignments to prioritize: {json.dumps(deadline_matrix, indent=2)}
        
        Create a priority matrix with:
        - Priority rank (1-N)
        - Reasoning for each ranking
        - Suggested time allocation
        - Risk assessment if delayed
        
        Return as JSON: {{"priority_matrix": [...]}}
        """
        
        response = self.llm.invoke([HumanMessage(content=prioritization_prompt)])
        
        try:
            priority_result = json.loads(response.content)
            state["priority_matrix"] = priority_result.get("priority_matrix", [])
        except:
            # Fallback: simple deadline-based prioritization
            sorted_assignments = sorted(deadline_matrix, key=lambda x: x["hours_until_due"])
            state["priority_matrix"] = [
                {
                    "rank": i + 1,
                    "assignment": assignment,
                    "reasoning": f"Due in {assignment['hours_until_due']} hours",
                    "suggested_time": assignment["estimated_hours"]
                }
                for i, assignment in enumerate(sorted_assignments)
            ]
        
        return state
    
    def optimize_study_schedule(self, state: AcademicState) -> AcademicState:
        """Generate optimized study schedule"""
        priority_matrix = state["priority_matrix"]
        stress_level = state["stress_indicators"]["stress_level"]
        
        schedule_prompt = f"""
        Create an optimized study schedule for the next 7 days based on:
        
        Priority Matrix: {json.dumps(priority_matrix[:10], indent=2)}
        Current Stress Level: {stress_level}
        
        Optimization principles:
        1. Pomodoro Technique (25-min focus, 5-min break)
        2. Peak productivity hours (9-11 AM, 2-4 PM, 7-9 PM)
        3. Spaced repetition for retention
        4. Adequate breaks to prevent burnout
        5. Buffer time for unexpected issues
        
        For high stress: Include more breaks and shorter sessions
        For critical deadlines: Prioritize immediate action items
        
        Return as JSON: {{"schedule_optimization": {{...}}}}
        """
        
        response = self.llm.invoke([HumanMessage(content=schedule_prompt)])
        
        try:
            schedule_result = json.loads(response.content)
            state["schedule_optimization"] = schedule_result.get("schedule_optimization", {})
        except:
            # Fallback schedule
            state["schedule_optimization"] = {
                "daily_schedule": [],
                "weekly_overview": {},
                "study_blocks": []
            }
        
        return state
    
    def generate_recommendations(self, state: AcademicState) -> AcademicState:
        """Generate personalized AI recommendations"""
        stress_metrics = state["stress_indicators"]
        priority_matrix = state["priority_matrix"]
        workload = state["workload_analysis"]
        
        recommendations = []
        
        # Stress-based recommendations
        if stress_metrics["stress_level"] in ["critical", "high"]:
            recommendations.append({
                "type": "stress_management",
                "priority": "urgent",
                "title": "Immediate Stress Relief Needed",
                "content": "Your stress level is high. Take a 15-minute break every hour, practice deep breathing, and consider reaching out to academic support services.",
                "action_items": [
                    "Schedule 15-minute breaks every hour",
                    "Practice 5-minute breathing exercises",
                    "Contact academic advisor if needed"
                ]
            })
        
        # Deadline-based recommendations
        critical_assignments = [p for p in priority_matrix if p.get("assignment", {}).get("calculated_urgency") == "critical"]
        if critical_assignments:
            recommendations.append({
                "type": "deadline_alert",
                "priority": "critical",
                "title": f"Critical Deadlines - {len(critical_assignments)} assignments",
                "content": "You have assignments due within 24 hours. Focus exclusively on these until completed.",
                "action_items": [f"Complete: {a['assignment']['title']}" for a in critical_assignments[:3]]
            })
        
        # Workload management
        if workload.get("total_estimated_hours", 0) > 30:
            recommendations.append({
                "type": "workload_management",
                "priority": "high",
                "title": "Heavy Workload Detected",
                "content": "Your workload is substantial. Consider breaking large tasks into smaller chunks and extending some deadlines if possible.",
                "action_items": [
                    "Break assignments into 2-3 hour chunks",
                    "Negotiate deadline extensions where possible",
                    "Focus on high-impact activities first"
                ]
            })
        
        # Study optimization
        recommendations.append({
            "type": "study_optimization",
            "priority": "medium",
            "title": "Optimize Your Study Sessions",
            "content": "Use the Pomodoro Technique and study during your peak hours for maximum efficiency.",
            "action_items": [
                "Use 25-minute focused study blocks",
                "Schedule difficult tasks during peak hours (9-11 AM)",
                "Take proper breaks to maintain focus"
            ]
        })
        
        state["recommendations"] = recommendations
        return state
    
    def create_action_plan(self, state: AcademicState) -> AcademicState:
        """Create comprehensive action plan"""
        priority_matrix = state["priority_matrix"]
        recommendations = state["recommendations"]
        schedule_optimization = state["schedule_optimization"]
        
        # Create immediate actions (next 24 hours)
        immediate_actions = []
        for item in priority_matrix[:3]:  # Top 3 priorities
            assignment = item.get("assignment", {})
            if assignment.get("hours_until_due", float('inf')) < 48:
                immediate_actions.append({
                    "task": assignment.get("title", "Unknown"),
                    "deadline": assignment.get("due_date"),
                    "estimated_time": assignment.get("estimated_hours", 0),
                    "priority": "immediate"
                })
        
        # Create weekly plan
        weekly_plan = {
            "week_overview": "Focus on immediate deadlines while maintaining steady progress on longer-term assignments",
            "daily_goals": {},
            "milestone_checkpoints": []
        }
        
        # Emergency protocols
        emergency_protocols = []
        if state["stress_indicators"]["stress_level"] == "critical":
            emergency_protocols.append("Contact academic advisor immediately")
            emergency_protocols.append("Consider requesting deadline extensions")
            emergency_protocols.append("Prioritize self-care and mental health")
        
        action_plan = {
            "immediate_actions": immediate_actions,
            "weekly_plan": weekly_plan,
            "emergency_protocols": emergency_protocols,
            "success_metrics": [
                "Complete all critical deadline assignments",
                "Maintain stress level below 'high'",
                "Stick to optimized study schedule"
            ],
            "review_schedule": "Daily check-ins at 6 PM, weekly review on Sundays"
        }
        
        state["action_plan"] = action_plan
        
        # Final summary message
        summary_msg = f"""
        Action Plan Created:
        - Immediate actions: {len(immediate_actions)} tasks
        - Weekly plan established
        - {len(recommendations)} recommendations generated
        - Emergency protocols: {len(emergency_protocols)} items
        
        Ready for implementation!
        """
        
        state["messages"].append(AIMessage(content=summary_msg))
        return state
    
    def route_based_on_urgency(self, state: AcademicState) -> str:
        """Route workflow based on urgency level"""
        workload = state.get("workload_analysis", {})
        
        if (workload.get("overdue_assignments", 0) > 0 or 
            workload.get("urgent_assignments", 0) > 2):
            return "high_urgency"
        return "normal"
    
    def run_complete_analysis(self, user_id: int, semester: str = "current") -> Dict:
        """Run the complete academic advisor workflow"""
        initial_state = {
            "messages": [],
            "user_id": user_id,
            "current_semester": semester,
            "workload_analysis": {},
            "priority_matrix": [],
            "schedule_optimization": {},
            "stress_indicators": {},
            "recommendations": [],
            "action_plan": {}
        }
        
        result = self.workflow.invoke(initial_state)
        return result

# Global workflow instance
academic_advisor = AcademicAdvisorWorkflow()
