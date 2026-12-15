export type TourStep = {
  title: string;
  body: string;
  target?: string;
  fallback?: string;
  dock?: boolean;
};

export type TourId =
  | 'home'
  | 'library'
  | 'tasks'
  | 'review'
  | 'plan'
  | 'settings'
  | 'course';

export const TOUR_VERSION = 'pt_walkthrough_v2';

export const TOURS: Record<
  TourId,
  { name: string; intro: string; steps: TourStep[] }
> = {
  home: {
    name: 'Home',
    intro: 'Start with what is left today.',
    steps: [
      {
        title: 'Today comes first.',
        body: 'This card shows the topics PrepTracker thinks you should study today. It is built from your exam dates and unfinished topics.',
        target: '[data-tour="home-today-plan"]',
      },
      {
        title: 'Progress means topics ticked.',
        body: 'Syllabus progress is now based on completed topics, not manual unit labels. Tick only what you actually studied.',
        target: '[data-tour="home-progress"]',
      },
      {
        title: 'Open a subject when you study.',
        body: 'Subject cards show topic progress and your next unfinished topic. Open one to tick topics, papers and resources.',
        target: '[data-tour="courses"], [data-tour="home-subjects"]',
        fallback: '[data-tour="home-progress"]',
      },
    ],
  },

  course: {
    name: 'Subject',
    intro: 'Tick topics one by one.',
    steps: [
      {
        title: 'Topic progress is the source of truth.',
        body: 'A unit becomes done when all its topics are ticked. You do not need to manually mark units as complete.',
        target: '[data-testid="subject-progress"]',
      },
      {
        title: 'Study the topics inside each unit.',
        body: 'Use the topic checklist while studying. Every tick updates the subject, dashboard and daily plan.',
        target: '[data-tour="unit-topics"]',
        fallback: '[data-tour="unit-heading"]',
      },
      {
        title: 'Solve previous-year papers near the unit.',
        body: 'Paper years live beside the unit so you can connect practice to the exact syllabus area.',
        target: '[data-tour="unit-pyq"]',
        fallback: '[data-tour="unit-heading"]',
      },
    ],
  },

  plan: {
    name: 'Today’s Plan',
    intro: 'Know what to study today.',
    steps: [
      {
        title: 'Dates power the plan.',
        body: 'Each subject needs an exam date. Missing dates are not guessed, because a wrong plan is worse than no plan.',
        target: '[data-testid="plan-tab"], [data-testid="plan-empty"]',
      },
      {
        title: 'Each subject keeps its own target.',
        body: 'Extra work in one subject does not replace another subject’s goal. The plan keeps the load honest.',
        target: '[data-tour="plan-stats"]',
        fallback: '[data-testid="plan-empty"]',
      },
      {
        title: 'Tick only covered topics.',
        body: 'Checking a topic records real syllabus progress. Do not tick a topic just to clear the number.',
        target: '[data-tour="plan-subject"]',
        fallback: '[data-testid="plan-empty"]',
      },
    ],
  },

  review: {
    name: 'Review',
    intro: 'Revise what you have already covered.',
    steps: [
      {
        title: 'Review is not the same as Plan.',
        body: 'Review brings back covered topics for recall. Plan chooses new topic work from your exam dates.',
        target: '[aria-label="Revise views"]',
      },
      {
        title: 'Keep recall small.',
        body: 'PrepTracker limits the daily review queue so overdue topics do not become a punishment.',
        target: '[data-tour="review-stats"]',
      },
      {
        title: 'Be honest.',
        body: 'Use Forgot when you could not explain it from memory. Use Got it when recall was clear.',
        target: '[data-tour="review-answer"]',
        fallback: '[data-tour="review-content"]',
      },
    ],
  },

  tasks: {
    name: 'Tasks',
    intro: 'Manual jobs, separate from the study plan.',
    steps: [
      {
        title: 'Tasks are your own jobs.',
        body: 'Use tasks for assignments, deadlines and reminders. They do not automatically tick syllabus topics.',
        target: '[data-tour="task-title"]',
      },
      {
        title: 'Link when useful.',
        body: 'A task can link to a subject or unit, but it can also stay general.',
        target: '[data-tour="task-links"]',
      },
      {
        title: 'Filter the list.',
        body: 'Use All, Active and Completed to keep the list readable during exam weeks.',
        target: '[data-tour="task-filters"]',
      },
    ],
  },

  library: {
    name: 'Library',
    intro: 'Keep resources close to the syllabus.',
    steps: [
      {
        title: 'Filter fast.',
        body: 'Search by title, author or subject. A low count usually means no resource matches the current filters.',
        target: '[data-tour="library-filters"]',
      },
      {
        title: 'Add useful links.',
        body: 'Custom resources are saved in this browser as links. PrepTracker does not upload files.',
        target: '[data-tour="library-add"]',
      },
      {
        title: 'Built-in links can be hidden.',
        body: 'Deleting a built-in resource hides it from your library. Custom links are removed.',
        target: '[data-tour="library-select"]',
      },
    ],
  },

  settings: {
    name: 'Settings',
    intro: 'Keep dates and backups safe.',
    steps: [
      {
        title: 'Exam dates matter.',
        body: 'Subject exam dates drive Today’s Plan. Add real dates when the timetable is out.',
        target: '[aria-controls="exam-dates-panel"]',
        fallback: '#exam-start',
      },
      {
        title: 'Back up before risk.',
        body: 'Your data lives in this browser. Export a backup before changing devices, clearing site data or reinstalling.',
        target: '[data-tour="backup-save"]',
      },
      {
        title: 'Erase means erase.',
        body: 'Erase all data removes the local profile, progress, tasks, resources and reviews from this browser.',
        target: '[data-tour="settings-danger"]',
      },
    ],
  },
};
