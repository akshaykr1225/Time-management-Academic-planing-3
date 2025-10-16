"""
Database setup script for StudyMind AI Assistant
Run this script to initialize the database with sample data
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from main import Base, User, Course, Assignment, Schedule
from datetime import datetime, timedelta
import random

# Database setup
DATABASE_URL = "sqlite:///./studymind.db"  # Change to PostgreSQL in production
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def create_tables():
    """Create all database tables"""
    Base.metadata.create_all(bind=engine)
    print("✅ Database tables created successfully")

def create_sample_data():
    """Create sample data for testing"""
    db = SessionLocal()
    
    try:
        # Create sample user
        user = User(
            name="John Doe",
            email="john.doe@university.edu",
            student_id="STU123456",
            preferences={
                "study_hours_per_day": 6,
                "break_duration": 15,
                "focus_time_blocks": 2,
                "preferred_study_times": ["09:00-11:00", "14:00-16:00", "19:00-21:00"]
            }
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        
        # Create sample courses
        courses = [
            Course(
                user_id=user.id,
                name="Database Systems",
                code="CS 4320",
                credits=3,
                instructor="Dr. Smith",
                schedule="MWF 10:00-11:00"
            ),
            Course(
                user_id=user.id,
                name="Machine Learning",
                code="CS 4350",
                credits=3,
                instructor="Dr. Johnson",
                schedule="TTh 14:00-15:30"
            ),
            Course(
                user_id=user.id,
                name="Algorithms",
                code="CS 4040",
                credits=3,
                instructor="Dr. Brown",
                schedule="MWF 13:00-14:00"
            )
        ]
        
        for course in courses:
            db.add(course)
        db.commit()
        
        # Create sample assignments
        assignments = [
            Assignment(
                user_id=user.id,
                title="Database Report",
                description="Comprehensive analysis of database optimization techniques",
                course="Database Systems",
                due_date=datetime.now() + timedelta(days=2),
                priority="urgent",
                status="in_progress",
                progress=60,
                estimated_hours=8,
                actual_hours=5,
                difficulty="hard"
            ),
            Assignment(
                user_id=user.id,
                title="ML Project Implementation",
                description="Build and train a neural network for image classification",
                course="Machine Learning",
                due_date=datetime.now() + timedelta(days=7),
                priority="high",
                status="in_progress",
                progress=30,
                estimated_hours=15,
                actual_hours=4,
                difficulty="hard"
            ),
            Assignment(
                user_id=user.id,
                title="Algorithm Analysis Essay",
                description="Compare time complexity of sorting algorithms",
                course="Algorithms",
                due_date=datetime.now() + timedelta(days=10),
                priority="medium",
                status="not_started",
                progress=0,
                estimated_hours=6,
                actual_hours=0,
                difficulty="medium"
            )
        ]
        
        for assignment in assignments:
            db.add(assignment)
        db.commit()
        
        # Create sample schedule events
        base_date = datetime.now().replace(hour=9, minute=0, second=0, microsecond=0)
        
        schedule_events = [
            Schedule(
                user_id=user.id,
                title="Database Systems Lecture",
                description="Chapter 5: Query Optimization",
                start_time=base_date,
                end_time=base_date + timedelta(hours=1, minutes=30),
                event_type="class"
            ),
            Schedule(
                user_id=user.id,
                title="ML Project Work",
                description="Complete data preprocessing",
                start_time=base_date + timedelta(hours=5),
                end_time=base_date + timedelta(hours=7),
                event_type="study"
            ),
            Schedule(
                user_id=user.id,
                title="Study Break",
                description="Recommended 15-minute break",
                start_time=base_date + timedelta(hours=7),
                end_time=base_date + timedelta(hours=7, minutes=15),
                event_type="break"
            )
        ]
        
        for event in schedule_events:
            db.add(event)
        db.commit()
        
        print("✅ Sample data created successfully")
        print(f"   - User: {user.name} (ID: {user.id})")
        print(f"   - Courses: {len(courses)}")
        print(f"   - Assignments: {len(assignments)}")
        print(f"   - Schedule Events: {len(schedule_events)}")
        
    except Exception as e:
        print(f"❌ Error creating sample data: {e}")
        db.rollback()
    finally:
        db.close()

def main():
    """Main setup function"""
    print("🚀 Setting up StudyMind database...")
    
    # Create tables
    create_tables()
    
    # Create sample data
    create_sample_data()
    
    print("\n🎉 Database setup complete!")
    print("You can now start the FastAPI server with: uvicorn main:app --reload")

if __name__ == "__main__":
    main()
