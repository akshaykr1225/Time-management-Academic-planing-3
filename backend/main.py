from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, Column, Integer, String, DateTime, Boolean, Text, ForeignKey, Float
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session, relationship
from pydantic import BaseModel
from datetime import datetime, timedelta
from typing import List, Optional
import os
from dotenv import load_dotenv
import asyncio
from .agent import student_ai_assistant, proactive_monitor

load_dotenv()

# Database setup
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./student_assistant.db")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Database Models
class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    name = Column(String)
    university = Column(String)
    major = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    courses = relationship("Course", back_populates="user")
    assignments = relationship("Assignment", back_populates="user")
    schedules = relationship("Schedule", back_populates="user")

class Course(Base):
    __tablename__ = "courses"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    name = Column(String)
    code = Column(String)
    credits = Column(Integer)
    instructor = Column(String)
    schedule_days = Column(String)  # JSON string of days
    start_time = Column(String)
    end_time = Column(String)
    semester = Column(String)
    
    user = relationship("User", back_populates="courses")
    assignments = relationship("Assignment", back_populates="course")

class Assignment(Base):
    __tablename__ = "assignments"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    course_id = Column(Integer, ForeignKey("courses.id"))
    title = Column(String)
    description = Column(Text)
    due_date = Column(DateTime)
    priority = Column(String, default="medium")  # low, medium, high, urgent
    status = Column(String, default="pending")  # pending, in_progress, completed
    estimated_hours = Column(Float)
    actual_hours = Column(Float, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User", back_populates="assignments")
    course = relationship("Course", back_populates="assignments")

class Schedule(Base):
    __tablename__ = "schedules"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    title = Column(String)
    description = Column(Text)
    start_time = Column(DateTime)
    end_time = Column(DateTime)
    event_type = Column(String)  # class, study, assignment, personal
    is_recurring = Column(Boolean, default=False)
    recurrence_pattern = Column(String)  # daily, weekly, monthly
    
    user = relationship("User", back_populates="schedules")

class AIRecommendation(Base):
    __tablename__ = "ai_recommendations"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    recommendation_type = Column(String)  # study_time, priority_change, break_reminder
    content = Column(Text)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

# Pydantic models
class UserCreate(BaseModel):
    email: str
    name: str
    university: str
    major: str

class CourseCreate(BaseModel):
    name: str
    code: str
    credits: int
    instructor: str
    schedule_days: str
    start_time: str
    end_time: str
    semester: str

class AssignmentCreate(BaseModel):
    course_id: int
    title: str
    description: str
    due_date: datetime
    priority: str
    estimated_hours: float

class ScheduleCreate(BaseModel):
    title: str
    description: str
    start_time: datetime
    end_time: datetime
    event_type: str
    is_recurring: bool = False
    recurrence_pattern: Optional[str] = None

# Create tables
Base.metadata.create_all(bind=engine)

# FastAPI app
app = FastAPI(title="Student AI Assistant", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# API Routes
@app.post("/users/")
def create_user(user: UserCreate, db: Session = Depends(get_db)):
    db_user = User(**user.dict())
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return db_user

@app.get("/users/{user_id}")
def get_user(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@app.post("/courses/")
def create_course(course: CourseCreate, user_id: int, db: Session = Depends(get_db)):
    db_course = Course(**course.dict(), user_id=user_id)
    db.add(db_course)
    db.commit()
    db.refresh(db_course)
    return db_course

@app.get("/courses/{user_id}")
def get_user_courses(user_id: int, db: Session = Depends(get_db)):
    courses = db.query(Course).filter(Course.user_id == user_id).all()
    return courses

@app.post("/assignments/")
def create_assignment(assignment: AssignmentCreate, user_id: int, db: Session = Depends(get_db)):
    db_assignment = Assignment(**assignment.dict(), user_id=user_id)
    db.add(db_assignment)
    db.commit()
    db.refresh(db_assignment)
    return db_assignment

@app.get("/assignments/{user_id}")
def get_user_assignments(user_id: int, db: Session = Depends(get_db)):
    assignments = db.query(Assignment).filter(Assignment.user_id == user_id).all()
    return assignments

@app.put("/assignments/{assignment_id}/priority")
def update_assignment_priority(assignment_id: int, priority: str, db: Session = Depends(get_db)):
    assignment = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found")
    assignment.priority = priority
    db.commit()
    return assignment

@app.get("/dashboard/{user_id}")
def get_dashboard_data(user_id: int, db: Session = Depends(get_db)):
    # Get upcoming assignments
    upcoming_assignments = db.query(Assignment).filter(
        Assignment.user_id == user_id,
        Assignment.due_date >= datetime.utcnow(),
        Assignment.status != "completed"
    ).order_by(Assignment.due_date).limit(5).all()
    
    # Get today's schedule
    today = datetime.utcnow().date()
    today_schedule = db.query(Schedule).filter(
        Schedule.user_id == user_id,
        Schedule.start_time >= datetime.combine(today, datetime.min.time()),
        Schedule.start_time < datetime.combine(today + timedelta(days=1), datetime.min.time())
    ).order_by(Schedule.start_time).all()
    
    # Get recent recommendations
    recommendations = db.query(AIRecommendation).filter(
        AIRecommendation.user_id == user_id,
        AIRecommendation.is_read == False
    ).order_by(AIRecommendation.created_at.desc()).limit(3).all()
    
    return {
        "upcoming_assignments": upcoming_assignments,
        "today_schedule": today_schedule,
        "recommendations": recommendations
    }

# AI agent endpoints
@app.post("/chat/{user_id}")
async def chat_with_ai(user_id: int, message: str, context: dict = None):
    """Chat with the AI assistant"""
    response = await student_ai_assistant.process_user_request(user_id, message, context)
    return response

@app.get("/ai/stats/{user_id}")
def get_user_ai_stats(user_id: int):
    """Get user AI interaction statistics"""
    return student_ai_assistant.get_user_stats(user_id)

@app.post("/ai/proactive-check/{user_id}")
async def trigger_proactive_check(user_id: int):
    """Trigger proactive monitoring for a user"""
    await proactive_monitor.force_check_user(user_id)
    return {"message": "Proactive check completed"}

@app.post("/ai/start-monitoring")
async def start_proactive_monitoring():
    """Start the proactive monitoring system"""
    asyncio.create_task(proactive_monitor.start_monitoring())
    return {"message": "Proactive monitoring started"}

@app.post("/ai/stop-monitoring")
def stop_proactive_monitoring():
    """Stop the proactive monitoring system"""
    proactive_monitor.stop_monitoring()
    return {"message": "Proactive monitoring stopped"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
