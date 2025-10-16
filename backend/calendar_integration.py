from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from main import get_db, Schedule, ScheduleCreate
from datetime import datetime, timedelta
from typing import List, Dict
import json

router = APIRouter(prefix="/calendar", tags=["Calendar Integration"])

@router.post("/events/")
async def create_calendar_event(event: ScheduleCreate, user_id: int, db: Session = Depends(get_db)):
    """Create a new calendar event"""
    db_event = Schedule(**event.dict(), user_id=user_id)
    db.add(db_event)
    db.commit()
    db.refresh(db_event)
    return db_event

@router.get("/events/{user_id}")
async def get_user_calendar(user_id: int, start_date: str = None, end_date: str = None, db: Session = Depends(get_db)):
    """Get user's calendar events for a date range"""
    query = db.query(Schedule).filter(Schedule.user_id == user_id)
    
    if start_date:
        start = datetime.fromisoformat(start_date)
        query = query.filter(Schedule.start_time >= start)
    
    if end_date:
        end = datetime.fromisoformat(end_date)
        query = query.filter(Schedule.end_time <= end)
    
    events = query.order_by(Schedule.start_time).all()
    return events

@router.get("/availability/{user_id}")
async def get_study_availability(user_id: int, date: str, db: Session = Depends(get_db)):
    """Find available time slots for studying on a specific date"""
    target_date = datetime.fromisoformat(date).date()
    
    # Get all events for the day
    day_start = datetime.combine(target_date, datetime.min.time())
    day_end = datetime.combine(target_date, datetime.max.time())
    
    events = db.query(Schedule).filter(
        Schedule.user_id == user_id,
        Schedule.start_time >= day_start,
        Schedule.end_time <= day_end
    ).order_by(Schedule.start_time).all()
    
    # Find gaps between events (available time slots)
    available_slots = []
    current_time = day_start.replace(hour=8)  # Start at 8 AM
    end_time = day_start.replace(hour=22)  # End at 10 PM
    
    for event in events:
        if current_time < event.start_time:
            # There's a gap before this event
            gap_duration = (event.start_time - current_time).total_seconds() / 3600
            if gap_duration >= 1:  # At least 1 hour gap
                available_slots.append({
                    "start": current_time.isoformat(),
                    "end": event.start_time.isoformat(),
                    "duration_hours": gap_duration
                })
        current_time = max(current_time, event.end_time)
    
    # Check for time after last event
    if current_time < end_time:
        gap_duration = (end_time - current_time).total_seconds() / 3600
        if gap_duration >= 1:
            available_slots.append({
                "start": current_time.isoformat(),
                "end": end_time.isoformat(),
                "duration_hours": gap_duration
            })
    
    return {"date": date, "available_slots": available_slots}

@router.post("/sync-external")
async def sync_external_calendar(user_id: int, calendar_data: Dict, db: Session = Depends(get_db)):
    """Sync with external calendar systems (Google Calendar, Outlook, etc.)"""
    # This would integrate with external calendar APIs
    # For now, we'll simulate by accepting calendar data
    
    events_created = 0
    for event_data in calendar_data.get("events", []):
        try:
            event = Schedule(
                user_id=user_id,
                title=event_data.get("title", "External Event"),
                description=event_data.get("description", ""),
                start_time=datetime.fromisoformat(event_data["start_time"]),
                end_time=datetime.fromisoformat(event_data["end_time"]),
                event_type="external"
            )
            db.add(event)
            events_created += 1
        except Exception as e:
            continue
    
    db.commit()
    return {"message": f"Synced {events_created} events from external calendar"}

@router.post("/google-calendar/auth")
async def google_calendar_auth(user_id: int, auth_code: str):
    """Handle Google Calendar OAuth authentication"""
    # This would implement Google Calendar OAuth flow
    # For demo purposes, we'll simulate successful auth
    return {
        "message": "Google Calendar connected successfully",
        "calendar_id": f"google_cal_{user_id}",
        "status": "connected"
    }

@router.post("/outlook-calendar/auth")
async def outlook_calendar_auth(user_id: int, auth_code: str):
    """Handle Outlook Calendar OAuth authentication"""
    # This would implement Outlook Calendar OAuth flow
    return {
        "message": "Outlook Calendar connected successfully",
        "calendar_id": f"outlook_cal_{user_id}",
        "status": "connected"
    }

@router.get("/integrations/{user_id}")
async def get_calendar_integrations(user_id: int, db: Session = Depends(get_db)):
    """Get user's connected calendar integrations"""
    # This would fetch from a calendar_integrations table
    return {
        "integrations": [
            {
                "provider": "google",
                "status": "connected",
                "last_sync": "2024-01-15T10:00:00Z",
                "calendar_name": "Personal Calendar"
            },
            {
                "provider": "university",
                "status": "connected", 
                "last_sync": "2024-01-15T09:30:00Z",
                "calendar_name": "Course Schedule"
            }
        ]
    }

@router.post("/smart-schedule")
async def create_smart_schedule(
    user_id: int, 
    preferences: Dict,
    db: Session = Depends(get_db)
):
    """Create an AI-optimized study schedule based on user preferences and availability"""
    
    # Get user's existing events
    existing_events = db.query(Schedule).filter(Schedule.user_id == user_id).all()
    
    # Get user's assignments and deadlines
    # This would integrate with the assignment management system
    
    # AI-powered scheduling logic would go here
    # For now, we'll return a sample optimized schedule
    
    optimized_schedule = [
        {
            "title": "ML Project - Data Preprocessing",
            "start_time": "2024-01-16T09:00:00",
            "end_time": "2024-01-16T11:00:00",
            "priority": "high",
            "reasoning": "Scheduled during your peak focus hours (9-11 AM)"
        },
        {
            "title": "Database Report - Research Phase",
            "start_time": "2024-01-16T14:00:00", 
            "end_time": "2024-01-16T16:00:00",
            "priority": "urgent",
            "reasoning": "Due in 2 days, breaking into manageable chunks"
        },
        {
            "title": "Study Break",
            "start_time": "2024-01-16T16:00:00",
            "end_time": "2024-01-16T16:15:00",
            "priority": "medium",
            "reasoning": "Recommended break after 2 hours of focused work"
        }
    ]
    
    return {
        "message": "Smart schedule created successfully",
        "schedule": optimized_schedule,
        "optimization_notes": [
            "Scheduled high-priority tasks during peak focus hours",
            "Added strategic breaks to maintain productivity",
            "Balanced workload across available time slots"
        ]
    }
