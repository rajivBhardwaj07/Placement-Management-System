# models/ — Context

Mongoose schemas. All have `timestamps: true`.

- `User` — auth identity. email(unique), passwordHash(select:false), role(admin|student|company),
  refs studentProfile/company. `password` virtual hashes via bcrypt pre-save. Methods:
  comparePassword, createResetToken. toJSON strips secrets. ROLES exported.
- `StudentProfile` — academics (branch, batch, cgpa, activeBacklogs), skills[], resumeUrl,
  resumeText(select:false), placementStatus(unplaced|placed|opted_out), placedAt{}.
  AI-cached: parsedResume, resumeScore{}. unique on user.
- `Company` — org profile, sectors[], logoUrl, HR contact, managedBy(recruiter user).
- `Drive` — company ref, title/role/ctc/jobType, eligibility{minCgpa,maxBacklogs,
  allowedBranches[],allowedBatches[],allowPlaced}, rounds[] (subdoc), applicationDeadline,
  status(draft|open|closed|completed). virtual isAcceptingApplications. JOB_TYPES/DRIVE_STATUS.
- `Application` — student+drive+company refs, status pipeline (APPLICATION_STATUS:
  applied→shortlisted→interview→selected/rejected), statusHistory[], roundResults[].
  AI-cached: aiMatchScore, aiSummary. UNIQUE index {student, drive}.
- `Notification` — per-user in-app notice. type, title, body, link, read. NOTIFICATION_TYPES.
- `Announcement` — TPO message, targetBranches[]/targetBatches[] (empty=all), pinned.

## Key invariants
- One Application per {student, drive} (unique index)
- Eligibility lives on Drive; enforcement in services/eligibility.service.js
- AI fields are caches — written by ai.controller/services, read everywhere else
