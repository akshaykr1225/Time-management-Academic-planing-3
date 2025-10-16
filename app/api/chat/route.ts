export const maxDuration = 30

interface Assignment {
  id: number
  title: string
  course: string
  dueDate: string
  priority: "urgent" | "high" | "medium" | "low"
  progress: number
  estimatedHours: number
  status: "pending" | "in_progress" | "completed"
}

interface StudySession {
  id: number
  assignmentId: number
  date: string
  startTime: string
  endTime: string
  duration: number
  completed: boolean
}

// Mock data - in a real app, this would come from a database
const mockAssignments: Assignment[] = [
  {
    id: 1,
    title: "Machine Learning Final Project",
    course: "CS 4641",
    dueDate: "2024-03-15",
    priority: "urgent",
    progress: 65,
    estimatedHours: 8,
    status: "in_progress",
  },
  {
    id: 2,
    title: "Database Design Report",
    course: "CS 3750",
    dueDate: "2024-03-18",
    priority: "high",
    progress: 30,
    estimatedHours: 6,
    status: "pending",
  },
  {
    id: 3,
    title: "Linear Algebra Problem Set",
    course: "MATH 2605",
    dueDate: "2024-03-20",
    priority: "medium",
    progress: 0,
    estimatedHours: 4,
    status: "pending",
  },
  {
    id: 4,
    title: "Ethics in Computing Essay",
    course: "CS 4001",
    dueDate: "2024-03-22",
    priority: "low",
    progress: 15,
    estimatedHours: 3,
    status: "pending",
  },
]

const mockStudySessions: StudySession[] = [
  {
    id: 1,
    assignmentId: 1,
    date: "2024-03-13",
    startTime: "14:00",
    endTime: "16:00",
    duration: 2,
    completed: true,
  },
  {
    id: 2,
    assignmentId: 1,
    date: "2024-03-14",
    startTime: "10:00",
    endTime: "12:00",
    duration: 2,
    completed: false,
  },
]

function analyzeWorkload(assignments: Assignment[]) {
  const urgentTasks = assignments.filter((a) => a.priority === "urgent" && a.status !== "completed")
  const highPriorityTasks = assignments.filter((a) => a.priority === "high" && a.status !== "completed")
  const totalHours = assignments.reduce((sum, a) => sum + (a.estimatedHours * (100 - a.progress)) / 100, 0)

  return {
    urgentTasks,
    highPriorityTasks,
    totalRemainingHours: Math.round(totalHours * 10) / 10,
    completionRate: Math.round((assignments.filter((a) => a.status === "completed").length / assignments.length) * 100),
  }
}

function generateSchedule(assignments: Assignment[]) {
  const pendingAssignments = assignments
    .filter((a) => a.status !== "completed")
    .sort((a, b) => {
      // Sort by priority and due date
      const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 }
      const aPriority = priorityOrder[a.priority]
      const bPriority = priorityOrder[b.priority]

      if (aPriority !== bPriority) return bPriority - aPriority
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
    })

  const schedule = []
  const today = new Date()

  for (let i = 0; i < Math.min(3, pendingAssignments.length); i++) {
    const assignment = pendingAssignments[i]
    const remainingHours = (assignment.estimatedHours * (100 - assignment.progress)) / 100
    const daysUntilDue = Math.ceil((new Date(assignment.dueDate).getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

    schedule.push({
      assignment: assignment.title,
      course: assignment.course,
      priority: assignment.priority,
      remainingHours: Math.round(remainingHours * 10) / 10,
      daysUntilDue,
      recommendedDailyHours: Math.max(1, Math.round((remainingHours / Math.max(1, daysUntilDue)) * 10) / 10),
    })
  }

  return schedule
}

function getStudyAdvice(message: string, assignments: Assignment[]) {
  const lowerMessage = message.toLowerCase()

  // Study techniques and academic advice
  const studyTopics = {
    "machine learning":
      "For machine learning, focus on understanding algorithms conceptually first, then implement them. Practice with real datasets and visualize your results.",
    database:
      "For database design, start with entity-relationship diagrams, normalize your tables, and practice writing complex queries. Understanding indexing is crucial.",
    "linear algebra":
      "Linear algebra builds on itself - master matrix operations, eigenvalues, and vector spaces. Visualize concepts geometrically when possible.",
    ethics:
      "For ethics essays, structure your arguments clearly, consider multiple perspectives, and use real-world examples to support your points.",
    programming:
      "Break down programming problems into smaller parts, write pseudocode first, and test frequently. Don't forget to comment your code.",
    math: "Mathematics requires consistent practice. Work through problems step-by-step, understand the underlying concepts, and don't just memorize formulas.",
    writing:
      "For academic writing, create an outline first, support arguments with evidence, and always proofread. Start early to allow time for revision.",
    study:
      "Effective studying involves active recall, spaced repetition, and the Pomodoro technique. Take breaks and vary your study locations.",
    "time management":
      "Use time-blocking, prioritize tasks by importance and urgency, and build in buffer time for unexpected delays.",
    stress:
      "Manage stress through regular exercise, adequate sleep, and breaking large tasks into smaller, manageable chunks. Don't hesitate to seek help.",
  }

  for (const [topic, advice] of Object.entries(studyTopics)) {
    if (lowerMessage.includes(topic)) {
      return advice
    }
  }

  return null
}

function generateTimeSlots() {
  const timeSlots = [
    { time: "6:00-7:00 AM", type: "Early Morning", energy: "High", best_for: "Difficult subjects like Math, Physics" },
    { time: "7:00-8:00 AM", type: "Morning", energy: "High", best_for: "Reading, memorization" },
    { time: "9:00-11:00 AM", type: "Peak Morning", energy: "Very High", best_for: "Complex problem solving" },
    { time: "2:00-4:00 PM", type: "Afternoon", energy: "Medium", best_for: "Practice problems, revision" },
    { time: "4:00-6:00 PM", type: "Late Afternoon", energy: "Medium", best_for: "Group study, discussions" },
    { time: "7:00-9:00 PM", type: "Evening", energy: "Medium", best_for: "Review, light reading" },
    { time: "9:00-10:00 PM", type: "Night", energy: "Low", best_for: "Planning next day, light review" },
  ]
  return timeSlots
}

function generateSubjectSchedule(subject: string, grade: string, duration = 7) {
  const subjects = {
    biology: {
      topics: ["Cell Biology", "Genetics", "Evolution", "Ecology", "Human Physiology", "Plant Biology", "Reproduction"],
      study_tips: "Use diagrams, create concept maps, practice with specimens",
      daily_hours: 1.5,
      best_times: ["9:00-11:00 AM", "2:00-4:00 PM"],
    },
    physics: {
      topics: ["Mechanics", "Thermodynamics", "Optics", "Electricity", "Magnetism", "Modern Physics"],
      study_tips: "Focus on problem-solving, understand formulas conceptually",
      daily_hours: 2,
      best_times: ["9:00-11:00 AM", "4:00-6:00 PM"],
    },
    chemistry: {
      topics: ["Atomic Structure", "Chemical Bonding", "Acids & Bases", "Organic Chemistry", "Periodic Table"],
      study_tips: "Practice equations, understand reaction mechanisms",
      daily_hours: 1.5,
      best_times: ["7:00-8:00 AM", "2:00-4:00 PM"],
    },
    mathematics: {
      topics: ["Algebra", "Geometry", "Trigonometry", "Statistics", "Coordinate Geometry"],
      study_tips: "Practice daily, solve previous year papers",
      daily_hours: 2,
      best_times: ["6:00-7:00 AM", "9:00-11:00 AM"],
    },
  }

  const subjectInfo = subjects[subject.toLowerCase()] || subjects.biology
  const timeSlots = generateTimeSlots()

  const schedule = []
  for (let day = 1; day <= duration; day++) {
    const dayName = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][day - 1]
    const topic = subjectInfo.topics[(day - 1) % subjectInfo.topics.length]
    const recommendedTime = subjectInfo.best_times[(day - 1) % subjectInfo.best_times.length]

    schedule.push({
      day: dayName,
      topic,
      time: recommendedTime,
      duration: `${subjectInfo.daily_hours} hours`,
      focus: day <= 3 ? "New concepts" : day <= 5 ? "Practice problems" : "Revision & tests",
    })
  }

  return { schedule, subjectInfo, timeSlots }
}

function analyzeUserQuery(message: string) {
  const lowerMessage = message.toLowerCase()

  // Extract subject mentions
  const subjects = ["biology", "physics", "chemistry", "mathematics", "math", "english", "history", "geography"]
  const mentionedSubject = subjects.find((subject) => lowerMessage.includes(subject))

  // Extract grade/class mentions
  const gradeMatch = lowerMessage.match(/(\d+)(?:th|st|nd|rd)?\s*(?:class|grade|standard)/i)
  const grade = gradeMatch ? gradeMatch[1] : "10"

  // Extract time-related requests
  const timeRequests = {
    schedule: lowerMessage.includes("schedule") || lowerMessage.includes("timetable") || lowerMessage.includes("plan"),
    time: lowerMessage.includes("time") || lowerMessage.includes("when"),
    free: lowerMessage.includes("free") || lowerMessage.includes("available"),
    best: lowerMessage.includes("best") || lowerMessage.includes("optimal") || lowerMessage.includes("good"),
  }

  return {
    subject: mentionedSubject,
    grade,
    timeRequests,
    isScheduleRequest: timeRequests.schedule || timeRequests.time,
    isTimeAnalysis: timeRequests.free || timeRequests.best,
  }
}

function generateMockResponse(message: string, assignments: Assignment[]): string {
  const lowerMessage = message.toLowerCase()
  const queryAnalysis = analyzeUserQuery(message)

  if (queryAnalysis.isScheduleRequest && queryAnalysis.subject) {
    const { schedule, subjectInfo, timeSlots } = generateSubjectSchedule(queryAnalysis.subject, queryAnalysis.grade)

    return `📚 **${queryAnalysis.subject.charAt(0).toUpperCase() + queryAnalysis.subject.slice(1)} Study Schedule for Class ${queryAnalysis.grade}**

Here's your personalized 7-day study plan:

**📅 Weekly Schedule:**
${schedule
  .map(
    (day, index) =>
      `**Day ${index + 1} (${day.day})**
• **Topic:** ${day.topic}
• **Time:** ${day.time} 
• **Duration:** ${day.duration}
• **Focus:** ${day.focus}
`,
  )
  .join("\n")}

**⏰ Best Study Times for ${queryAnalysis.subject.charAt(0).toUpperCase() + queryAnalysis.subject.slice(1)}:**
${subjectInfo.best_times.map((time) => `• ${time} - High concentration period`).join("\n")}

**💡 Study Tips:**
• ${subjectInfo.study_tips}
• Take 10-minute breaks every hour
• Review previous day's topic for 15 minutes before starting new content
• Practice questions daily for better retention

**📊 Time Analysis:**
• **Peak Performance:** 9:00-11:00 AM (Best for new concepts)
• **Good Focus:** 2:00-4:00 PM (Practice problems)
• **Review Time:** 7:00-9:00 PM (Revision)

Would you like me to adjust this schedule based on your other commitments or create a detailed study plan for a specific topic?`
  }

  if (queryAnalysis.isTimeAnalysis || lowerMessage.includes("free time") || lowerMessage.includes("available")) {
    const timeSlots = generateTimeSlots()

    return `⏰ **Optimal Study Time Analysis**

Based on cognitive research and your energy patterns, here are the best times to study:

**🌅 Morning Sessions (Recommended)**
${timeSlots
  .slice(0, 3)
  .map(
    (slot) =>
      `• **${slot.time}** - ${slot.type}
  Energy Level: ${slot.energy}
  Best for: ${slot.best_for}`,
  )
  .join("\n\n")}

**🌆 Afternoon/Evening Options**
${timeSlots
  .slice(3)
  .map(
    (slot) =>
      `• **${slot.time}** - ${slot.type}
  Energy Level: ${slot.energy}
  Best for: ${slot.best_for}`,
  )
  .join("\n\n")}

**📈 Your Personalized Recommendations:**
1. **Prime Time:** 9:00-11:00 AM for your most challenging subjects
2. **Secondary:** 2:00-4:00 PM for practice and problem-solving
3. **Review Time:** 7:00-9:00 PM for revision and planning

**🎯 Free Time Optimization:**
• **Weekday mornings:** 1-2 hours before school
• **After school:** 2-3 hours (with breaks)
• **Weekends:** 4-5 hours (split into sessions)

**💡 Pro Tips:**
• Avoid studying immediately after meals (energy dips)
• Use weekends for longer, focused sessions
• Keep evenings lighter for better sleep

What subject would you like me to create a specific time-optimized schedule for?`
  }

  if (lowerMessage.includes("biology") && !queryAnalysis.isScheduleRequest) {
    return `🧬 **Biology Study Guide for Class ${queryAnalysis.grade}**

**📖 Key Topics to Master:**
1. **Cell Biology** - Structure, organelles, cell division
2. **Genetics** - Heredity, DNA, chromosomes, Mendel's laws
3. **Evolution** - Natural selection, adaptation, speciation
4. **Ecology** - Ecosystems, food chains, environmental issues
5. **Human Physiology** - Body systems, homeostasis
6. **Plant Biology** - Photosynthesis, plant structure, reproduction
7. **Reproduction** - Human reproductive system, development

**🎯 Study Strategy:**
• **Visual Learning:** Draw diagrams for every process
• **Active Recall:** Explain concepts without looking at notes
• **Practice:** Solve NCERT questions and previous year papers
• **Memory Aids:** Create mnemonics for complex terms

**⏰ Recommended Study Schedule:**
• **Daily:** 1.5 hours (1 hour new content + 30 min revision)
• **Best Times:** 9:00-10:30 AM or 2:00-3:30 PM
• **Weekly:** 2 hours for practice tests and doubt clearing

**📚 Resources:**
• NCERT textbook (primary)
• Previous year question papers
• Biology diagrams and charts
• Online simulations for complex processes

**🔬 Practical Tips:**
• Make labeled diagrams for each chapter
• Create a biology dictionary for technical terms
• Form study groups for discussing complex topics
• Use flashcards for quick revision

Need help with any specific biology topic or want a detailed chapter-wise schedule?`
  }

  // Workload analysis responses
  if (lowerMessage.includes("workload") || lowerMessage.includes("analysis") || lowerMessage.includes("analyze")) {
    const workloadAnalysis = analyzeWorkload(assignments)
    return `📊 **Workload Analysis**

Based on your current assignments, here's what I see:

**Current Status:**
• ${workloadAnalysis.urgentTasks.length} urgent task(s) requiring immediate attention
• ${workloadAnalysis.highPriorityTasks.length} high-priority task(s) 
• ${workloadAnalysis.totalRemainingHours} hours of work remaining
• ${workloadAnalysis.completionRate}% completion rate

**Urgent Tasks:**
${workloadAnalysis.urgentTasks.map((task) => `• ${task.title} (${task.course}) - ${task.progress}% complete`).join("\n")}

**Recommendations:**
1. Focus on your Machine Learning project first - it's urgent and needs 2.8 more hours
2. Start the Database Design Report soon to avoid last-minute stress
3. Consider breaking larger tasks into 2-hour study sessions

Would you like me to create a detailed study schedule for this week?`
  }

  // Schedule creation responses
  if (lowerMessage.includes("schedule") || lowerMessage.includes("plan") || lowerMessage.includes("time")) {
    const schedule = generateSchedule(assignments)
    return `📅 **Optimized Study Schedule**

Here's your personalized study plan for the next few days:

${schedule
  .map(
    (item, index) => `**${index + 1}. ${item.assignment}** (${item.course})
• Priority: ${item.priority.toUpperCase()}
• Remaining: ${item.remainingHours} hours
• Days until due: ${item.daysUntilDue}
• Recommended: ${item.recommendedDailyHours}h/day

`,
  )
  .join("")}

**Study Tips:**
• Use the Pomodoro technique (25min work, 5min break)
• Start with your most challenging subject when you're fresh
• Take a 15-minute break between different subjects
• Review previous work before starting new material

Would you like specific study techniques for any of these subjects?`
  }

  // Priority and assignment help
  if (lowerMessage.includes("priority") || lowerMessage.includes("assignment") || lowerMessage.includes("due")) {
    return `📚 **Assignment Prioritization**

Based on urgency and importance, here's your priority order:

**🔴 URGENT (Do Today)**
1. Machine Learning Final Project (CS 4641) - Due in 2 days, 35% remaining

**🟡 HIGH PRIORITY (This Week)**  
2. Database Design Report (CS 3750) - Due in 5 days, 70% remaining

**🟢 MEDIUM PRIORITY (Next Week)**
3. Linear Algebra Problem Set (MATH 2605) - Due in 7 days, not started
4. Ethics in Computing Essay (CS 4001) - Due in 9 days, 15% complete

**Action Plan:**
• Dedicate 3 hours today to Machine Learning project
• Schedule 2 hours tomorrow for Database report
• Block time this weekend for Linear Algebra
• Start outlining the Ethics essay by Friday

Need help with study techniques for any specific subject?`
  }

  // Subject-specific study advice
  if (lowerMessage.includes("machine learning") || lowerMessage.includes("ml")) {
    return `🤖 **Machine Learning Study Guide**

For your ML final project, here's a focused approach:

**Key Areas to Review:**
• Supervised vs Unsupervised Learning
• Algorithm selection (when to use what)
• Model evaluation metrics (precision, recall, F1-score)
• Overfitting and regularization techniques
• Feature engineering and selection

**Project Tips:**
1. **Data Preprocessing** - Clean your data first, handle missing values
2. **Baseline Model** - Start simple (linear regression/logistic regression)
3. **Feature Engineering** - Create meaningful features from raw data
4. **Model Comparison** - Try 3-4 different algorithms
5. **Validation** - Use cross-validation, not just train/test split

**Time Allocation for Remaining Work:**
• Data analysis & preprocessing: 1 hour
• Model implementation: 1.5 hours  
• Results analysis & visualization: 30 minutes

Would you like specific help with any algorithm or concept?`
  }

  if (lowerMessage.includes("database") || lowerMessage.includes("sql")) {
    return `🗄️ **Database Design Study Guide**

For your database report, focus on these core concepts:

**Essential Topics:**
• Entity-Relationship (ER) modeling
• Normalization (1NF, 2NF, 3NF, BCNF)
• SQL query optimization
• Indexing strategies
• ACID properties and transactions

**Report Structure Suggestion:**
1. **Introduction** - Problem statement and requirements
2. **ER Diagram** - Entities, relationships, cardinalities
3. **Schema Design** - Normalized tables with primary/foreign keys
4. **Sample Queries** - Complex SELECT statements with JOINs
5. **Performance Analysis** - Indexing strategy and query optimization

**Study Approach:**
• Draw ER diagrams by hand first
• Practice writing complex SQL queries
• Understand WHY normalization matters (reduce redundancy)
• Learn about different types of database indexes

Need help with specific SQL concepts or normalization rules?`
  }

  if (lowerMessage.includes("stress") || lowerMessage.includes("overwhelm") || lowerMessage.includes("anxious")) {
    return `🧘 **Managing Academic Stress**

I understand you're feeling overwhelmed. Here are proven strategies:

**Immediate Relief:**
• Take 5 deep breaths (4 seconds in, 6 seconds out)
• Break your biggest task into 15-minute chunks
• Write down everything you're worried about
• Remember: You don't have to be perfect, just consistent

**Long-term Strategies:**
1. **Time Blocking** - Schedule specific times for each subject
2. **Progress Tracking** - Celebrate small wins daily
3. **Support System** - Study groups, office hours, tutoring
4. **Self-Care** - 7-8 hours sleep, regular meals, exercise

**Academic Perspective:**
Your current 65% completion rate shows you're making progress! The Machine Learning project is already 65% done - that's significant work completed.

**This Week's Focus:**
Instead of thinking "I have so much to do," try "I have 2.8 hours left on ML project - totally manageable."

Would you like help breaking down any specific assignment into smaller, less overwhelming tasks?`
  }

  // General study techniques
  if (lowerMessage.includes("study") || lowerMessage.includes("learn") || lowerMessage.includes("technique")) {
    return `🧠 **Effective Study Techniques**

Here are research-backed methods for better learning:

**Active Learning Strategies:**
• **Feynman Technique** - Explain concepts in simple terms
• **Spaced Repetition** - Review material at increasing intervals
• **Active Recall** - Test yourself without looking at notes
• **Interleaving** - Mix different topics in one study session

**Subject-Specific Tips:**
• **Math/CS** - Work problems, don't just read solutions
• **Writing** - Outline first, write in chunks, revise separately
• **Memorization** - Use mnemonics and visual associations
• **Concepts** - Create mind maps and concept connections

**Study Environment:**
• Remove distractions (phone in another room)
• Use website blockers during study time
• Change locations occasionally (library, coffee shop)
• Study with natural light when possible

**Time Management:**
• Pomodoro Technique: 25min work, 5min break
• Time-blocking: Assign specific hours to subjects
• Buffer time: Add 25% extra time to estimates

Which subject would you like specific study strategies for?`
  }

  if (!queryAnalysis.subject && !lowerMessage.includes("workload") && !lowerMessage.includes("schedule")) {
    return `👋 **Academic Assistant - How Can I Help?**

I can provide personalized study support! Here's what I can do:

**📚 Subject-Specific Help**
• Create detailed study schedules for any subject
• Provide study techniques and tips
• Suggest optimal study times based on your energy levels
• Help with exam preparation strategies

**⏰ Time Management**
• Analyze your free time and suggest study slots
• Create personalized timetables
• Optimize your daily study routine
• Balance multiple subjects effectively

**📊 Academic Planning**
• Prioritize assignments and deadlines
• Break down large projects into manageable tasks
• Track your progress and completion rates
• Provide motivation and study tips

**🎯 Try These Specific Requests:**
• "Schedule a timetable for biology for 10th class"
• "What's the best time to study mathematics?"
• "Help me plan my free time for studying"
• "Create a study schedule for physics"
• "I need help managing my workload"
• "What are good study techniques for chemistry?"

**Current Status:** You have ${assignments.length} assignments with ${analyzeWorkload(assignments).totalRemainingHours} hours of work remaining.

What subject or topic would you like help with today?`
  }
}

export async function POST(req: Request) {
  try {
    const { messages } = await req.json()
    const lastMessage = messages[messages.length - 1]?.content || ""

    console.log("[v0] Received chat request:", lastMessage)

    // Generate mock response
    const responseText = generateMockResponse(lastMessage, mockAssignments)

    console.log("[v0] Generated mock response length:", responseText.length)

    // Create a streaming response to simulate real AI behavior
    const encoder = new TextEncoder()

    const stream = new ReadableStream({
      async start(controller) {
        // Add a small delay to simulate processing
        await new Promise((resolve) => setTimeout(resolve, 500))

        // Stream the response word by word for realistic effect
        const words = responseText.split(" ")

        for (let i = 0; i < words.length; i++) {
          const word = i === 0 ? words[i] : " " + words[i]
          controller.enqueue(encoder.encode(word))

          // Small delay between words for streaming effect
          await new Promise((resolve) => setTimeout(resolve, 30))
        }

        controller.close()
      },
    })

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    })
  } catch (error) {
    console.error("[v0] Error in chat API:", error)
    return new Response(JSON.stringify({ error: "Failed to process request" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    })
  }
}
