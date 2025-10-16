from langgraph import StateGraph, END
from langchain.schema import BaseMessage, HumanMessage, AIMessage
from langchain_openai import ChatOpenAI
from typing import TypedDict, List, Dict, Any, Annotated
from datetime import datetime, timedelta, time
import json
import operator
from sqlalchemy.orm import Session
from ..main import SessionLocal, Schedule, Assignment, Course

class ScheduleState(TypedDict):
    messages: Annotated[List[BaseMessage], operator.add]
    user_id: int
    target_date_range: Dict[str, str]
    existing_commitments: List[Dict]
    assignment_requirements: List[Dict]
    availability_windows: List[Dict]
    optimized_schedule: Dict[str, Any]
    conflict_resolutions: List[Dict]
    productivity_insights: Dict[str, Any]

class ScheduleOptimizerWorkflow:
    def __init__(self):
        self.llm = ChatOpenAI(model="gpt-4", temperature=0.1)
        self.workflow = self._build_workflow()
    
    def _build_workflow(self) -> StateGraph:
        """Build the schedule optimization workflow"""
        workflow = StateGraph(ScheduleState)
        
        # Analysis nodes
        workflow.add_node("analyze_existing_schedule", self.analyze_existing_schedule)
        workflow.add_node("identify_availability", self.identify_availability)
        workflow.add_node("assess_assignment_requirements", self.assess_assignment_requirements)
        workflow.add_node("detect_conflicts", self.detect_conflicts)
        
        # Optimization nodes
        workflow.add_node("optimize_time_blocks", self.optimize_time_blocks)
        workflow.add_node("apply_productivity_principles", self.apply_productivity_principles)
        workflow.add_node("resolve_conflicts", self.resolve_conflicts)
        workflow.add_node("generate_final_schedule", self.generate_final_schedule)
        
        # Sequential flow
        workflow.add_edge("analyze_existing_schedule", "identify_availability")
        workflow.add_edge("identify_availability", "assess_assignment_requirements")
        workflow.add_edge("assess_assignment_requirements", "detect_conflicts")
        workflow.add_edge("detect_conflicts", "optimize_time_blocks")
        workflow.add_edge("optimize_time_blocks", "apply_productivity_principles")
        workflow.add_edge("apply_productivity_principles", "resolve_conflicts")
        workflow.add_edge("resolve_conflicts", "generate_final_schedule")
        workflow.add_edge("generate_final_schedule", END)
        
        workflow.set_entry_point("analyze_existing_schedule")
        return workflow.compile()
    
    def analyze_existing_schedule(self, state: ScheduleState) -> ScheduleState:
        """Analyze current schedule and commitments"""
        db = SessionLocal()
        try:
            user_id = state["user_id"]
            date_range = state["target_date_range"]
            
            start_date = datetime.fromisoformat(date_range["start"])
            end_date = datetime.fromisoformat(date_range["end"])
            
            # Get existing schedule items
            existing_events = db.query(Schedule).filter(
                Schedule.user_id == user_id,
                Schedule.start_time >= start_date,
                Schedule.end_time <= end_date
            ).order_by(Schedule.start_time).all()
            
            # Categorize commitments
            commitments = {
                "classes": [],
                "study_sessions": [],
                "personal": [],
                "external": []
            }
            
            for event in existing_events:
                event_data = {
                    "id": event.id,
                    "title": event.title,
                    "start": event.start_time.isoformat(),
                    "end": event.end_time.isoformat(),
                    "duration_hours": (event.end_time - event.start_time).total_seconds() / 3600,
                    "type": event.event_type,
                    "is_recurring": event.is_recurring
                }
                
                if event.event_type == "class":
                    commitments["classes"].append(event_data)
                elif event.event_type == "study":
                    commitments["study_sessions"].append(event_data)
                elif event.event_type == "personal":
                    commitments["personal"].append(event_data)
                else:
                    commitments["external"].append(event_data)
            
            state["existing_commitments"] = commitments
            
            # Calculate schedule density
            total_scheduled_hours = sum(
                (datetime.fromisoformat(event["end"]) - datetime.fromisoformat(event["start"])).total_seconds() / 3600
                for category in commitments.values()
                for event in category
            )
            
            days_in_range = (end_date - start_date).days + 1
            avg_daily_commitment = total_scheduled_hours / days_in_range if days_in_range > 0 else 0
            
            analysis_msg = f"""
            Schedule Analysis Complete:
            - Classes: {len(commitments['classes'])} sessions
            - Study sessions: {len(commitments['study_sessions'])} sessions
            - Personal commitments: {len(commitments['personal'])} items
            - External events: {len(commitments['external'])} items
            - Average daily commitment: {avg_daily_commitment:.1f} hours
            """
            
            state["messages"].append(AIMessage(content=analysis_msg))
            return state
            
        finally:
            db.close()
    
    def identify_availability(self, state: ScheduleState) -> ScheduleState:
        """Identify available time windows for scheduling"""
        commitments = state["existing_commitments"]
        date_range = state["target_date_range"]
        
        start_date = datetime.fromisoformat(date_range["start"])
        end_date = datetime.fromisoformat(date_range["end"])
        
        # Define productive hours (can be customized per user)
        productive_hours = {
            "morning": (time(8, 0), time(12, 0)),    # 8 AM - 12 PM
            "afternoon": (time(13, 0), time(17, 0)), # 1 PM - 5 PM
            "evening": (time(18, 0), time(22, 0))    # 6 PM - 10 PM
        }
        
        availability_windows = []
        
        # Check each day in the range
        current_date = start_date.date()
        while current_date <= end_date.date():
            daily_events = []
            
            # Collect all events for this day
            for category in commitments.values():
                for event in category:
                    event_start = datetime.fromisoformat(event["start"])
                    if event_start.date() == current_date:
                        daily_events.append(event)
            
            # Sort events by start time
            daily_events.sort(key=lambda x: datetime.fromisoformat(x["start"]))
            
            # Find gaps between events for each productive period
            for period_name, (period_start, period_end) in productive_hours.items():
                period_start_dt = datetime.combine(current_date, period_start)
                period_end_dt = datetime.combine(current_date, period_end)
                
                available_slots = self._find_available_slots(
                    daily_events, period_start_dt, period_end_dt
                )
                
                for slot in available_slots:
                    availability_windows.append({
                        "date": current_date.isoformat(),
                        "period": period_name,
                        "start": slot["start"],
                        "end": slot["end"],
                        "duration_hours": slot["duration_hours"],
                        "productivity_score": self._calculate_productivity_score(period_name, slot["start"])
                    })
            
            current_date += timedelta(days=1)
        
        state["availability_windows"] = availability_windows
        
        total_available_hours = sum(window["duration_hours"] for window in availability_windows)
        
        availability_msg = f"""
        Availability Analysis:
        - Total available windows: {len(availability_windows)}
        - Total available hours: {total_available_hours:.1f}
        - Best productivity windows: {len([w for w in availability_windows if w['productivity_score'] >= 0.8])}
        """
        
        state["messages"].append(AIMessage(content=availability_msg))
        return state
    
    def assess_assignment_requirements(self, state: ScheduleState) -> ScheduleState:
        """Assess assignment time requirements and constraints"""
        db = SessionLocal()
        try:
            user_id = state["user_id"]
            date_range = state["target_date_range"]
            
            start_date = datetime.fromisoformat(date_range["start"])
            end_date = datetime.fromisoformat(date_range["end"])
            
            # Get assignments due within the date range
            assignments = db.query(Assignment).filter(
                Assignment.user_id == user_id,
                Assignment.due_date >= start_date,
                Assignment.due_date <= end_date + timedelta(days=7),  # Include some buffer
                Assignment.status != "completed"
            ).order_by(Assignment.due_date).all()
            
            assignment_requirements = []
            
            for assignment in assignments:
                # Calculate time pressure
                days_until_due = (assignment.due_date - datetime.utcnow()).days
                time_pressure = "low"
                if days_until_due <= 1:
                    time_pressure = "critical"
                elif days_until_due <= 3:
                    time_pressure = "high"
                elif days_until_due <= 7:
                    time_pressure = "medium"
                
                # Estimate session breakdown
                total_hours = assignment.estimated_hours or 3  # Default 3 hours
                optimal_session_length = min(total_hours, 2.5)  # Max 2.5 hour sessions
                sessions_needed = max(1, int(total_hours / optimal_session_length))
                
                assignment_requirements.append({
                    "id": assignment.id,
                    "title": assignment.title,
                    "course": assignment.course.name if assignment.course else "Unknown",
                    "due_date": assignment.due_date.isoformat(),
                    "priority": assignment.priority,
                    "time_pressure": time_pressure,
                    "total_hours_needed": total_hours,
                    "optimal_session_length": optimal_session_length,
                    "sessions_needed": sessions_needed,
                    "flexibility": "low" if time_pressure in ["critical", "high"] else "medium"
                })
            
            state["assignment_requirements"] = assignment_requirements
            
            total_assignment_hours = sum(req["total_hours_needed"] for req in assignment_requirements)
            
            requirements_msg = f"""
            Assignment Requirements:
            - Total assignments to schedule: {len(assignment_requirements)}
            - Total hours needed: {total_assignment_hours:.1f}
            - Critical assignments: {len([r for r in assignment_requirements if r['time_pressure'] == 'critical'])}
            - High priority assignments: {len([r for r in assignment_requirements if r['time_pressure'] == 'high'])}
            """
            
            state["messages"].append(AIMessage(content=requirements_msg))
            return state
            
        finally:
            db.close()
    
    def detect_conflicts(self, state: ScheduleState) -> ScheduleState:
        """Detect potential scheduling conflicts and constraints"""
        availability = state["availability_windows"]
        requirements = state["assignment_requirements"]
        
        total_available_hours = sum(window["duration_hours"] for window in availability)
        total_required_hours = sum(req["total_hours_needed"] for req in requirements)
        
        conflicts = []
        
        # Time shortage conflict
        if total_required_hours > total_available_hours:
            conflicts.append({
                "type": "time_shortage",
                "severity": "high",
                "description": f"Need {total_required_hours:.1f} hours but only {total_available_hours:.1f} available",
                "suggested_resolution": "Extend deadline, reduce scope, or find additional time slots"
            })
        
        # Critical deadline conflicts
        critical_assignments = [req for req in requirements if req["time_pressure"] == "critical"]
        high_productivity_hours = sum(
            window["duration_hours"] for window in availability 
            if window["productivity_score"] >= 0.8
        )
        
        critical_hours_needed = sum(req["total_hours_needed"] for req in critical_assignments)
        
        if critical_hours_needed > high_productivity_hours:
            conflicts.append({
                "type": "critical_deadline_conflict",
                "severity": "critical",
                "description": f"Critical assignments need {critical_hours_needed:.1f} hours but only {high_productivity_hours:.1f} high-productivity hours available",
                "suggested_resolution": "Use all available high-productivity time for critical assignments"
            })
        
        # Session length conflicts
        for req in requirements:
            suitable_windows = [
                w for w in availability 
                if w["duration_hours"] >= req["optimal_session_length"]
            ]
            
            if len(suitable_windows) < req["sessions_needed"]:
                conflicts.append({
                    "type": "session_length_conflict",
                    "severity": "medium",
                    "assignment": req["title"],
                    "description": f"Need {req['sessions_needed']} sessions of {req['optimal_session_length']} hours each",
                    "suggested_resolution": "Break into smaller sessions or extend some time windows"
                })
        
        state["conflict_resolutions"] = conflicts
        
        conflict_msg = f"""
        Conflict Detection:
        - Total conflicts found: {len(conflicts)}
        - Critical conflicts: {len([c for c in conflicts if c['severity'] == 'critical'])}
        - High severity conflicts: {len([c for c in conflicts if c['severity'] == 'high'])}
        - Time utilization: {(total_required_hours/total_available_hours*100):.1f}%
        """
        
        state["messages"].append(AIMessage(content=conflict_msg))
        return state
    
    def optimize_time_blocks(self, state: ScheduleState) -> ScheduleState:
        """Optimize time block allocation using AI"""
        availability = state["availability_windows"]
        requirements = state["assignment_requirements"]
        conflicts = state["conflict_resolutions"]
        
        optimization_prompt = f"""
        As an AI schedule optimizer, create the most efficient time block allocation.
        
        Available Time Windows: {json.dumps(availability, indent=2)}
        Assignment Requirements: {json.dumps(requirements, indent=2)}
        Detected Conflicts: {json.dumps(conflicts, indent=2)}
        
        Optimization Principles:
        1. Match high-priority assignments to high-productivity windows
        2. Respect optimal session lengths when possible
        3. Leave buffer time between sessions
        4. Prioritize critical deadlines
        5. Balance workload across days
        
        Create an optimal allocation that:
        - Assigns specific time windows to assignments
        - Minimizes conflicts
        - Maximizes productivity
        - Maintains sustainable pace
        
        Return as JSON: {{"optimized_blocks": [...]}}
        """
        
        response = self.llm.invoke([HumanMessage(content=optimization_prompt)])
        
        try:
            optimization_result = json.loads(response.content)
            optimized_blocks = optimization_result.get("optimized_blocks", [])
        except:
            # Fallback: simple priority-based allocation
            optimized_blocks = self._fallback_optimization(availability, requirements)
        
        state["optimized_schedule"] = {"time_blocks": optimized_blocks}
        return state
    
    def apply_productivity_principles(self, state: ScheduleState) -> ScheduleState:
        """Apply productivity principles to the schedule"""
        optimized_blocks = state["optimized_schedule"]["time_blocks"]
        
        productivity_enhancements = []
        
        for block in optimized_blocks:
            enhancements = []
            
            # Pomodoro technique for long sessions
            if block.get("duration_hours", 0) > 1.5:
                enhancements.append("Apply Pomodoro: 25min work + 5min break cycles")
            
            # Pre-session preparation
            enhancements.append("5-minute setup: gather materials, clear workspace")
            
            # Post-session review
            enhancements.append("5-minute review: summarize progress, plan next steps")
            
            # Energy management
            session_time = datetime.fromisoformat(block.get("start", ""))
            hour = session_time.hour
            
            if 9 <= hour <= 11:
                enhancements.append("Peak morning energy: tackle most challenging tasks")
            elif 14 <= hour <= 16:
                enhancements.append("Afternoon focus: good for analytical work")
            elif 19 <= hour <= 21:
                enhancements.append("Evening session: review and lighter tasks")
            
            productivity_enhancements.append({
                "block_id": block.get("id"),
                "assignment": block.get("assignment"),
                "enhancements": enhancements
            })
        
        state["productivity_insights"] = {
            "enhancements": productivity_enhancements,
            "general_principles": [
                "Take 15-minute breaks between different subjects",
                "Stay hydrated and maintain good posture",
                "Use active recall and spaced repetition",
                "Eliminate distractions during focus time"
            ]
        }
        
        return state
    
    def resolve_conflicts(self, state: ScheduleState) -> ScheduleState:
        """Resolve scheduling conflicts with intelligent solutions"""
        conflicts = state["conflict_resolutions"]
        optimized_blocks = state["optimized_schedule"]["time_blocks"]
        
        resolutions = []
        
        for conflict in conflicts:
            if conflict["type"] == "time_shortage":
                resolutions.append({
                    "conflict_type": conflict["type"],
                    "solution": "Extend study hours into evening slots",
                    "implementation": "Add 1-2 hour evening sessions on weekdays",
                    "trade_offs": "May impact sleep schedule"
                })
            
            elif conflict["type"] == "critical_deadline_conflict":
                resolutions.append({
                    "conflict_type": conflict["type"],
                    "solution": "Reallocate all high-productivity time to critical assignments",
                    "implementation": "Move non-critical tasks to lower-productivity windows",
                    "trade_offs": "Other assignments may need deadline extensions"
                })
            
            elif conflict["type"] == "session_length_conflict":
                resolutions.append({
                    "conflict_type": conflict["type"],
                    "solution": "Break assignments into smaller, more flexible sessions",
                    "implementation": "Use 1-hour minimum sessions instead of optimal length",
                    "trade_offs": "May require more context switching"
                })
        
        # Apply resolutions to the schedule
        resolved_schedule = self._apply_conflict_resolutions(optimized_blocks, resolutions)
        state["optimized_schedule"]["resolved_blocks"] = resolved_schedule
        state["optimized_schedule"]["resolutions_applied"] = resolutions
        
        return state
    
    def generate_final_schedule(self, state: ScheduleState) -> ScheduleState:
        """Generate the final optimized schedule"""
        resolved_blocks = state["optimized_schedule"].get("resolved_blocks", [])
        productivity_insights = state["productivity_insights"]
        
        # Create daily schedule breakdown
        daily_schedules = {}
        for block in resolved_blocks:
            start_time = datetime.fromisoformat(block["start"])
            date_key = start_time.date().isoformat()
            
            if date_key not in daily_schedules:
                daily_schedules[date_key] = []
            
            daily_schedules[date_key].append({
                "time": f"{start_time.strftime('%H:%M')} - {datetime.fromisoformat(block['end']).strftime('%H:%M')}",
                "assignment": block["assignment"],
                "duration": f"{block['duration_hours']:.1f}h",
                "type": block.get("session_type", "study"),
                "productivity_tips": [
                    tip for enhancement in productivity_insights["enhancements"]
                    if enhancement["assignment"] == block["assignment"]
                    for tip in enhancement.get("enhancements", [])
                ]
            })
        
        # Sort daily schedules
        for date in daily_schedules:
            daily_schedules[date].sort(key=lambda x: x["time"])
        
        # Generate schedule summary
        total_study_hours = sum(block["duration_hours"] for block in resolved_blocks)
        unique_assignments = len(set(block["assignment"] for block in resolved_blocks))
        
        final_schedule = {
            "daily_schedules": daily_schedules,
            "summary": {
                "total_study_hours": total_study_hours,
                "assignments_covered": unique_assignments,
                "average_daily_hours": total_study_hours / len(daily_schedules) if daily_schedules else 0,
                "schedule_efficiency": "high"  # Could be calculated based on conflicts resolved
            },
            "success_tips": productivity_insights["general_principles"],
            "next_review": (datetime.utcnow() + timedelta(days=3)).isoformat()
        }
        
        state["optimized_schedule"]["final"] = final_schedule
        
        final_msg = f"""
        Final Schedule Generated:
        - Total study hours scheduled: {total_study_hours:.1f}
        - Assignments covered: {unique_assignments}
        - Days planned: {len(daily_schedules)}
        - Average daily commitment: {final_schedule['summary']['average_daily_hours']:.1f} hours
        
        Schedule is ready for implementation!
        """
        
        state["messages"].append(AIMessage(content=final_msg))
        return state
    
    def _find_available_slots(self, daily_events: List[Dict], period_start: datetime, period_end: datetime) -> List[Dict]:
        """Find available time slots within a period"""
        slots = []
        current_time = period_start
        
        for event in daily_events:
            event_start = datetime.fromisoformat(event["start"])
            event_end = datetime.fromisoformat(event["end"])
            
            # Check if event overlaps with our period
            if event_end <= period_start or event_start >= period_end:
                continue
            
            # Adjust event times to period boundaries
            event_start = max(event_start, period_start)
            event_end = min(event_end, period_end)
            
            # Add slot before event if there's time
            if current_time < event_start:
                duration = (event_start - current_time).total_seconds() / 3600
                if duration >= 0.5:  # Minimum 30 minutes
                    slots.append({
                        "start": current_time.isoformat(),
                        "end": event_start.isoformat(),
                        "duration_hours": duration
                    })
            
            current_time = max(current_time, event_end)
        
        # Add final slot if there's time left
        if current_time < period_end:
            duration = (period_end - current_time).total_seconds() / 3600
            if duration >= 0.5:
                slots.append({
                    "start": current_time.isoformat(),
                    "end": period_end.isoformat(),
                    "duration_hours": duration
                })
        
        return slots
    
    def _calculate_productivity_score(self, period_name: str, start_time_str: str) -> float:
        """Calculate productivity score for a time slot"""
        start_time = datetime.fromisoformat(start_time_str)
        hour = start_time.hour
        
        # Peak productivity hours get higher scores
        if period_name == "morning" and 9 <= hour <= 11:
            return 1.0
        elif period_name == "afternoon" and 14 <= hour <= 16:
            return 0.9
        elif period_name == "evening" and 19 <= hour <= 21:
            return 0.7
        else:
            return 0.6
    
    def _fallback_optimization(self, availability: List[Dict], requirements: List[Dict]) -> List[Dict]:
        """Fallback optimization when AI fails"""
        blocks = []
        
        # Sort requirements by priority and deadline
        priority_order = {"critical": 4, "urgent": 3, "high": 2, "medium": 1, "low": 0}
        sorted_requirements = sorted(
            requirements,
            key=lambda x: (priority_order.get(x["time_pressure"], 0), x["due_date"]),
            reverse=True
        )
        
        # Sort availability by productivity score
        sorted_availability = sorted(availability, key=lambda x: x["productivity_score"], reverse=True)
        
        used_windows = set()
        
        for req in sorted_requirements:
            sessions_scheduled = 0
            hours_remaining = req["total_hours_needed"]
            
            for window in sorted_availability:
                if window["start"] in used_windows:
                    continue
                
                if hours_remaining <= 0:
                    break
                
                session_duration = min(hours_remaining, window["duration_hours"], req["optimal_session_length"])
                
                if session_duration >= 0.5:  # Minimum 30 minutes
                    blocks.append({
                        "id": f"block_{len(blocks)}",
                        "assignment": req["title"],
                        "start": window["start"],
                        "end": (datetime.fromisoformat(window["start"]) + timedelta(hours=session_duration)).isoformat(),
                        "duration_hours": session_duration,
                        "session_type": "study",
                        "priority": req["priority"]
                    })
                    
                    hours_remaining -= session_duration
                    sessions_scheduled += 1
                    used_windows.add(window["start"])
        
        return blocks
    
    def _apply_conflict_resolutions(self, blocks: List[Dict], resolutions: List[Dict]) -> List[Dict]:
        """Apply conflict resolutions to the schedule blocks"""
        # For now, return blocks as-is
        # In a full implementation, this would modify blocks based on resolutions
        return blocks
    
    def optimize_schedule(self, user_id: int, start_date: str, end_date: str) -> Dict:
        """Run the complete schedule optimization workflow"""
        initial_state = {
            "messages": [],
            "user_id": user_id,
            "target_date_range": {"start": start_date, "end": end_date},
            "existing_commitments": [],
            "assignment_requirements": [],
            "availability_windows": [],
            "optimized_schedule": {},
            "conflict_resolutions": [],
            "productivity_insights": {}
        }
        
        result = self.workflow.invoke(initial_state)
        return result

# Global optimizer instance
schedule_optimizer = ScheduleOptimizerWorkflow()
