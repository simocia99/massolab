import { lazy } from 'react';

// Page name -> chunk loader. URLs are "/<PageName>" exactly like the Base44 site.
const LOADERS = {
  Home: () => import('./pages/Home.jsx'),
  Blog: () => import('./pages/Blog.jsx'),
  BlogPost: () => import('./pages/BlogPost.jsx'),
  BookingEntry: () => import('./pages/BookingEntry.jsx'),
  ClientArea: () => import('./pages/ClientArea.jsx'),
  ClientLogin: () => import('./pages/ClientLogin.jsx'),
  GuestBooking: () => import('./pages/GuestBooking.jsx'),
  LeaveReview: () => import('./pages/LeaveReview.jsx'),
  TherapistDashboard: () => import('./pages/TherapistDashboard.jsx'),
  TherapistLogin: () => import('./pages/TherapistLogin.jsx'),
  AppointmentAction: () => import('./pages/AppointmentAction.jsx'),
  IntakeForm: () => import('./pages/IntakeForm.jsx'),
  Percorsi: () => import('./pages/Percorsi.jsx'),
  Trattamento: () => import('./pages/Trattamento.jsx'),
  PostSessionFeedback: () => import('./pages/PostSessionFeedback.jsx'),
};

export const PAGES = Object.fromEntries(Object.entries(LOADERS).map(([name, load]) => [name, lazy(load)]));
export const MAIN_PAGE = 'Home';

/** Downloads page chunks ahead of time, so opening them later never shows the loading spinner. */
export const preloadPages = (names) => names.forEach((name) => LOADERS[name]?.().catch(() => {}));
