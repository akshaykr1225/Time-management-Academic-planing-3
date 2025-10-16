from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from sqlalchemy.orm import Session
from main import get_db, User, Assignment, Schedule
from datetime import datetime, timedelta
from typing import List, Dict, Optional
import json
from pydantic import BaseModel

router = APIRouter(prefix="/notifications", tags=["Notification System"])

class NotificationCreate(BaseModel):
    title: str
    message: str
    type: str  # reminder, deadline, achievement, system, ai_suggestion
    priority: str  # low, medium, high, urgent
    actionable: bool = False
    action_url: Optional[str] = None
    action_text: Optional[str] = None

class NotificationSettings(BaseModel):
    deadline_reminders: bool = True
    study_break_reminders: bool = True
    ai_suggestions: bool = True
    achievement_notifications: bool = True
    email_notifications: bool = False
    push_notifications: bool = True
    reminder_advance_days: int = 3
    quiet_hours_start: str = "22:00"
    quiet_hours_end: str = "08:00"

class Notification(BaseModel):
    id: str
    user_id: int
    title: str
    message: str
    type: str
    priority: str
    timestamp: datetime
    read: bool = False
    actionable: bool = False
    action_url: Optional[str] = None
    action_text: Optional[str] = None

# In-memory storage for demo (would use database in production)
notifications_store: Dict[int, List[Notification]] = {}
settings_store: Dict[int, NotificationSettings] = {}

@router.post("/")
async def create_notification(
    user_id: int, 
    notification: NotificationCreate,
    background_tasks: BackgroundTasks
):
    """Create a new notification for a user"""
    new_notification = Notification(
        id=str(len(notifications_store.get(user_id, [])) + 1),
        user_id=user_id,
        timestamp=datetime.now(),
        **notification.dict()
    )
    
    if user_id not in notifications_store:
        notifications_store[user_id] = []
    
    notifications_store[user_id].append(new_notification)
    
    # Send push notification if enabled
    user_settings = settings_store.get(user_id, NotificationSettings())
    if user_settings.push_notifications:
        background_tasks.add_task(send_push_notification, user_id, new_notification)
    
    return {"message": "Notification created successfully", "notification_id": new_notification.id}

@router.get("/{user_id}")
async def get_user_notifications(
    user_id: int,
    unread_only: bool = False,
    type_filter: Optional[str] = None,
    priority_filter: Optional[str] = None
):
    """Get notifications for a user with optional filtering"""
    user_notifications = notifications_store.get(user_id, [])
    
    if unread_only:
        user_notifications = [n for n in user_notifications if not n.read]
    
    if type_filter:
        user_notifications = [n for n in user_notifications if n.type == type_filter]
    
    if priority_filter:
        user_notifications = [n for n in user_notifications if n.priority == priority_filter]
    
    # Sort by timestamp (newest first)
    user_notifications.sort(key=lambda x: x.timestamp, reverse=True)
    
    return {
        "notifications": user_notifications,
        "total_count": len(notifications_store.get(user_id, [])),
        "unread_count": len([n for n in notifications_store.get(user_id, []) if not n.read])
    }

@router.put("/{user_id}/{notification_id}/read")
async def mark_notification_read(user_id: int, notification_id: str):
    """Mark a notification as read"""
    user_notifications = notifications_store.get(user_id, [])
    
    for notification in user_notifications:
        if notification.id == notification_id:
            notification.read = True
            return {"message": "Notification marked as read"}
    
    raise HTTPException(status_code=404, detail="Notification not found")

@router.put("/{user_id}/read-all")
async def mark_all_notifications_read(user_id: int):
    """Mark all notifications as read for a user"""
    user_notifications = notifications_store.get(user_id, [])
    
    for notification in user_notifications:
        notification.read = True
    
    return {"message": f"Marked {len(user_notifications)} notifications as read"}

@router.delete("/{user_id}/{notification_id}")
async def delete_notification(user_id: int, notification_id: str):
    """Delete a specific notification"""
    user_notifications = notifications_store.get(user_id, [])
    
    notifications_store[user_id] = [n for n in user_notifications if n.id != notification_id]
    
    return {"message": "Notification deleted successfully"}

@router.get("/{user_id}/settings")
async def get_notification_settings(user_id: int):
    """Get notification settings for a user"""
    return settings_store.get(user_id, NotificationSettings())

@router.put("/{user_id}/settings")
async def update_notification_settings(user_id: int, settings: NotificationSettings):
    """Update notification settings for a user"""
    settings_store[user_id] = settings
    return {"message": "Notification settings updated successfully"}

@router.post("/generate-reminders")
async def generate_automatic_reminders(background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    """Generate automatic reminders for all users based on their assignments and schedules"""
    
    # This would typically be called by a scheduled job (cron/celery)
    users = db.query(User).all()
    
    for user in users:
        user_settings = settings_store.get(user.id, NotificationSettings())
        
        # Generate deadline reminders
        if user_settings.deadline_reminders:
            background_tasks.add_task(generate_deadline_reminders, user.id, db)
        
        # Generate study break reminders
        if user_settings.study_break_reminders:
            background_tasks.add_task(generate_study_break_reminders, user.id, db)
        
        # Generate AI suggestions
        if user_settings.ai_suggestions:
            background_tasks.add_task(generate_ai_suggestions, user.id, db)
    
    return {"message": "Automatic reminder generation initiated"}

async def generate_deadline_reminders(user_id: int, db: Session):
    """Generate deadline reminder notifications"""
    now = datetime.now()
    reminder_window = now + timedelta(days=settings_store.get(user_id, NotificationSettings()).reminder_advance_days)
    
    # Get assignments due within reminder window
    upcoming_assignments = db.query(Assignment).filter(
        Assignment.user_id == user_id,
        Assignment.due_date <= reminder_window,
        Assignment.due_date > now,
        Assignment.status != "completed"
    ).all()
    
    for assignment in upcoming_assignments:
        days_until_due = (assignment.due_date - now).days
        
        if days_until_due <= 1:
            priority = "urgent"
            title = "Assignment Due Tomorrow!"
        elif days_until_due <= 2:
            priority = "high"
            title = "Assignment Due Soon"
        else:
            priority = "medium"
            title = "Upcoming Deadline"
        
        notification = Notification(
            id=f"deadline_{assignment.id}_{int(now.timestamp())}",
            user_id=user_id,
            title=title,
            message=f"Your {assignment.title} is due in {days_until_due} day{'s' if days_until_due != 1 else ''}. You're {assignment.progress}% complete.",
            type="deadline",
            priority=priority,
            timestamp=now,
            actionable=True,
            action_url=f"/assignments/{assignment.id}",
            action_text="Continue Working"
        )
        
        if user_id not in notifications_store:
            notifications_store[user_id] = []
        notifications_store[user_id].append(notification)

async def generate_study_break_reminders(user_id: int, db: Session):
    """Generate study break reminder notifications"""
    # This would integrate with time tracking to detect long study sessions
    # For demo, we'll create a sample break reminder
    
    now = datetime.now()
    notification = Notification(
        id=f"break_{user_id}_{int(now.timestamp())}",
        user_id=user_id,
        title="Study Break Recommended",
        message="You've been studying for 2 hours. Take a 15-minute break to maintain focus.",
        type="reminder",
        priority="medium",
        timestamp=now,
        actionable=True,
        action_text="Start Break"
    )
    
    if user_id not in notifications_store:
        notifications_store[user_id] = []
    notifications_store[user_id].append(notification)

async def generate_ai_suggestions(user_id: int, db: Session):
    """Generate AI-powered suggestions and recommendations"""
    now = datetime.now()
    
    # Sample AI suggestions (would be generated by actual AI analysis)
    suggestions = [
        {
            "title": "Optimal Study Time Found",
            "message": "I found 3 hours of free time tomorrow morning - perfect for your ML project!",
            "action_text": "Schedule Time"
        },
        {
            "title": "Productivity Tip",
            "message": "Your focus is highest between 9-11 AM. Schedule difficult tasks during this window.",
            "action_text": "Apply Tip"
        },
        {
            "title": "Schedule Optimization",
            "message": "I can reorganize your week to give you 2 extra hours for the Database Report.",
            "action_text": "Optimize Schedule"
        }
    ]
    
    # Randomly select a suggestion (in production, this would be AI-generated)
    import random
    suggestion = random.choice(suggestions)
    
    notification = Notification(
        id=f"ai_suggestion_{user_id}_{int(now.timestamp())}",
        user_id=user_id,
        title=suggestion["title"],
        message=suggestion["message"],
        type="ai_suggestion",
        priority="medium",
        timestamp=now,
        actionable=True,
        action_text=suggestion["action_text"]
    )
    
    if user_id not in notifications_store:
        notifications_store[user_id] = []
    notifications_store[user_id].append(notification)

async def send_push_notification(user_id: int, notification: Notification):
    """Send push notification to user's devices"""
    # This would integrate with push notification services (Firebase, OneSignal, etc.)
    print(f"Sending push notification to user {user_id}: {notification.title}")
    
    # Simulate push notification sending
    return {"status": "sent", "user_id": user_id, "notification_id": notification.id}

@router.post("/test-notification/{user_id}")
async def create_test_notification(user_id: int):
    """Create a test notification for development/testing"""
    test_notification = Notification(
        id=f"test_{int(datetime.now().timestamp())}",
        user_id=user_id,
        title="Test Notification",
        message="This is a test notification to verify the system is working correctly.",
        type="system",
        priority="low",
        timestamp=datetime.now(),
        actionable=False
    )
    
    if user_id not in notifications_store:
        notifications_store[user_id] = []
    notifications_store[user_id].append(test_notification)
    
    return {"message": "Test notification created", "notification": test_notification}

@router.get("/analytics/{user_id}")
async def get_notification_analytics(user_id: int):
    """Get notification analytics for a user"""
    user_notifications = notifications_store.get(user_id, [])
    
    total_notifications = len(user_notifications)
    read_notifications = len([n for n in user_notifications if n.read])
    unread_notifications = total_notifications - read_notifications
    
    # Notification type breakdown
    type_breakdown = {}
    priority_breakdown = {}
    
    for notification in user_notifications:
        type_breakdown[notification.type] = type_breakdown.get(notification.type, 0) + 1
        priority_breakdown[notification.priority] = priority_breakdown.get(notification.priority, 0) + 1
    
    # Recent activity (last 7 days)
    week_ago = datetime.now() - timedelta(days=7)
    recent_notifications = [n for n in user_notifications if n.timestamp >= week_ago]
    
    return {
        "summary": {
            "total_notifications": total_notifications,
            "read_notifications": read_notifications,
            "unread_notifications": unread_notifications,
            "read_rate": (read_notifications / total_notifications * 100) if total_notifications > 0 else 0
        },
        "breakdown": {
            "by_type": type_breakdown,
            "by_priority": priority_breakdown
        },
        "recent_activity": {
            "last_7_days": len(recent_notifications),
            "daily_average": len(recent_notifications) / 7
        }
    }
