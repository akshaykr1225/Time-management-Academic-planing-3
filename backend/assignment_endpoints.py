from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from main import get_db, Assignment, AssignmentCreate, AssignmentUpdate
from datetime import datetime, timedelta
from typing import List, Dict, Optional
import json

router = APIRouter(prefix="/assignments", tags=["Assignment Management"])

@router.post("/", response_model=Assignment)
async def create_assignment(assignment: AssignmentCreate, user_id: int, db: Session = Depends(get_db)):
    """Create a new assignment"""
    db_assignment = Assignment(**assignment.dict(), user_id=user_id)
    db.add(db_assignment)
    db.commit()
    db.refresh(db_assignment)
    return db_assignment

@router.get("/{user_id}", response_model=List[Assignment])
async def get_user_assignments(
    user_id: int, 
    status: Optional[str] = None,
    priority: Optional[str] = None,
    course: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Get user's assignments with optional filtering"""
    query = db.query(Assignment).filter(Assignment.user_id == user_id)
    
    if status:
        query = query.filter(Assignment.status == status)
    if priority:
        query = query.filter(Assignment.priority == priority)
    if course:
        query = query.filter(Assignment.course.ilike(f"%{course}%"))
    
    assignments = query.order_by(Assignment.due_date).all()
    return assignments

@router.put("/{assignment_id}", response_model=Assignment)
async def update_assignment(
    assignment_id: int, 
    assignment_update: AssignmentUpdate, 
    db: Session = Depends(get_db)
):
    """Update an assignment"""
    db_assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not db_assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    
    for field, value in assignment_update.dict(exclude_unset=True).items():
        setattr(db_assignment, field, value)
    
    db.commit()
    db.refresh(db_assignment)
    return db_assignment

@router.delete("/{assignment_id}")
async def delete_assignment(assignment_id: int, db: Session = Depends(get_db)):
    """Delete an assignment"""
    db_assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not db_assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    
    db.delete(db_assignment)
    db.commit()
    return {"message": "Assignment deleted successfully"}

@router.get("/analytics/{user_id}")
async def get_assignment_analytics(user_id: int, db: Session = Depends(get_db)):
    """Get assignment analytics and insights"""
    assignments = db.query(Assignment).filter(Assignment.user_id == user_id).all()
    
    total_assignments = len(assignments)
    completed = len([a for a in assignments if a.status == "completed"])
    in_progress = len([a for a in assignments if a.status == "in_progress"])
    overdue = len([a for a in assignments if a.status == "overdue"])
    
    # Calculate average completion time
    completed_assignments = [a for a in assignments if a.status == "completed" and a.actual_hours]
    avg_completion_time = sum(a.actual_hours for a in completed_assignments) / len(completed_assignments) if completed_assignments else 0
    
    # Time estimation accuracy
    estimation_accuracy = []
    for assignment in completed_assignments:
        if assignment.estimated_hours > 0:
            accuracy = (assignment.estimated_hours / assignment.actual_hours) * 100
            estimation_accuracy.append(min(accuracy, 200))  # Cap at 200% for outliers
    
    avg_estimation_accuracy = sum(estimation_accuracy) / len(estimation_accuracy) if estimation_accuracy else 0
    
    # Upcoming deadlines
    now = datetime.now()
    upcoming_deadlines = []
    for assignment in assignments:
        if assignment.status != "completed":
            days_until_due = (assignment.due_date - now).days
            if days_until_due <= 7:  # Next 7 days
                upcoming_deadlines.append({
                    "title": assignment.title,
                    "course": assignment.course,
                    "due_date": assignment.due_date.isoformat(),
                    "days_until_due": days_until_due,
                    "priority": assignment.priority
                })
    
    # Course workload distribution
    course_workload = {}
    for assignment in assignments:
        if assignment.course not in course_workload:
            course_workload[assignment.course] = {
                "total": 0,
                "completed": 0,
                "estimated_hours": 0,
                "actual_hours": 0
            }
        course_workload[assignment.course]["total"] += 1
        if assignment.status == "completed":
            course_workload[assignment.course]["completed"] += 1
        course_workload[assignment.course]["estimated_hours"] += assignment.estimated_hours or 0
        course_workload[assignment.course]["actual_hours"] += assignment.actual_hours or 0
    
    return {
        "summary": {
            "total_assignments": total_assignments,
            "completed": completed,
            "in_progress": in_progress,
            "overdue": overdue,
            "completion_rate": (completed / total_assignments * 100) if total_assignments > 0 else 0
        },
        "performance": {
            "avg_completion_time": round(avg_completion_time, 2),
            "estimation_accuracy": round(avg_estimation_accuracy, 1),
            "productivity_trend": "improving"  # This would be calculated based on historical data
        },
        "upcoming_deadlines": sorted(upcoming_deadlines, key=lambda x: x["days_until_due"]),
        "course_workload": course_workload
    }

@router.post("/prioritize/{user_id}")
async def ai_prioritize_assignments(user_id: int, db: Session = Depends(get_db)):
    """Use AI to prioritize assignments based on deadlines, difficulty, and workload"""
    assignments = db.query(Assignment).filter(
        Assignment.user_id == user_id,
        Assignment.status.in_(["not_started", "in_progress"])
    ).all()
    
    # AI prioritization logic
    prioritized_assignments = []
    
    for assignment in assignments:
        # Calculate priority score based on multiple factors
        days_until_due = (assignment.due_date - datetime.now()).days
        urgency_score = max(0, 10 - days_until_due)  # Higher score for closer deadlines
        
        difficulty_scores = {"easy": 1, "medium": 2, "hard": 3}
        difficulty_score = difficulty_scores.get(assignment.difficulty, 2)
        
        priority_scores = {"low": 1, "medium": 2, "high": 3, "urgent": 4}
        priority_score = priority_scores.get(assignment.priority, 2)
        
        # Calculate estimated effort remaining
        progress_decimal = assignment.progress / 100
        effort_remaining = assignment.estimated_hours * (1 - progress_decimal)
        
        # Combined priority score
        combined_score = (urgency_score * 0.4) + (priority_score * 0.3) + (difficulty_score * 0.2) + (effort_remaining * 0.1)
        
        prioritized_assignments.append({
            "assignment": {
                "id": assignment.id,
                "title": assignment.title,
                "course": assignment.course,
                "due_date": assignment.due_date.isoformat(),
                "priority": assignment.priority,
                "progress": assignment.progress,
                "estimated_hours": assignment.estimated_hours
            },
            "ai_priority_score": round(combined_score, 2),
            "days_until_due": days_until_due,
            "effort_remaining": round(effort_remaining, 1),
            "recommendation": get_priority_recommendation(assignment, days_until_due, effort_remaining)
        })
    
    # Sort by AI priority score (descending)
    prioritized_assignments.sort(key=lambda x: x["ai_priority_score"], reverse=True)
    
    return {
        "message": "Assignments prioritized using AI analysis",
        "prioritized_assignments": prioritized_assignments,
        "recommendations": [
            "Focus on high-urgency assignments first",
            "Break large assignments into smaller tasks",
            "Schedule difficult work during peak focus hours",
            "Consider deadline proximity when planning"
        ]
    }

def get_priority_recommendation(assignment, days_until_due, effort_remaining):
    """Generate AI recommendation for assignment prioritization"""
    if days_until_due <= 1 and effort_remaining > 2:
        return "URGENT: Start immediately - high effort needed with tight deadline"
    elif days_until_due <= 2:
        return "HIGH: Prioritize this week - deadline approaching"
    elif effort_remaining > 8:
        return "PLAN: Large assignment - break into smaller tasks"
    elif assignment.difficulty == "hard":
        return "FOCUS: Schedule during peak concentration hours"
    else:
        return "NORMAL: Include in regular study schedule"

@router.post("/break-down/{assignment_id}")
async def ai_break_down_assignment(assignment_id: int, db: Session = Depends(get_db)):
    """Use AI to break down a large assignment into manageable subtasks"""
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    
    # AI-generated subtask breakdown based on assignment type and description
    subtasks = generate_subtasks(assignment)
    
    return {
        "assignment_id": assignment_id,
        "title": assignment.title,
        "suggested_subtasks": subtasks,
        "total_estimated_time": sum(task["estimated_minutes"] for task in subtasks),
        "breakdown_strategy": get_breakdown_strategy(assignment)
    }

def generate_subtasks(assignment):
    """Generate AI-powered subtask breakdown"""
    # This would use actual AI/LLM to analyze the assignment description
    # For now, we'll provide template-based suggestions
    
    if "report" in assignment.title.lower() or "essay" in assignment.title.lower():
        return [
            {"title": "Research and gather sources", "estimated_minutes": 120, "priority": "high"},
            {"title": "Create outline", "estimated_minutes": 30, "priority": "high"},
            {"title": "Write introduction", "estimated_minutes": 45, "priority": "medium"},
            {"title": "Write main body", "estimated_minutes": 180, "priority": "high"},
            {"title": "Write conclusion", "estimated_minutes": 60, "priority": "medium"},
            {"title": "Review and edit", "estimated_minutes": 90, "priority": "medium"},
            {"title": "Final formatting", "estimated_minutes": 30, "priority": "low"}
        ]
    elif "project" in assignment.title.lower():
        return [
            {"title": "Project planning and requirements", "estimated_minutes": 60, "priority": "high"},
            {"title": "Design and architecture", "estimated_minutes": 120, "priority": "high"},
            {"title": "Implementation phase 1", "estimated_minutes": 240, "priority": "high"},
            {"title": "Implementation phase 2", "estimated_minutes": 240, "priority": "high"},
            {"title": "Testing and debugging", "estimated_minutes": 120, "priority": "medium"},
            {"title": "Documentation", "estimated_minutes": 90, "priority": "medium"},
            {"title": "Final review and submission", "estimated_minutes": 60, "priority": "low"}
        ]
    else:
        return [
            {"title": "Initial research and planning", "estimated_minutes": 90, "priority": "high"},
            {"title": "Main work phase", "estimated_minutes": 180, "priority": "high"},
            {"title": "Review and refinement", "estimated_minutes": 60, "priority": "medium"},
            {"title": "Final preparation", "estimated_minutes": 30, "priority": "low"}
        ]

def get_breakdown_strategy(assignment):
    """Provide strategy recommendations for assignment completion"""
    days_until_due = (assignment.due_date - datetime.now()).days
    
    if days_until_due <= 3:
        return "Sprint Strategy: Focus on essential tasks first, minimize perfectionism"
    elif days_until_due <= 7:
        return "Balanced Strategy: Steady progress with quality focus"
    else:
        return "Marathon Strategy: Consistent daily progress with thorough research"
