
export enum OnboardingStep {
  LOGIN = 'LOGIN',
  GST_VERIFICATION = 'GST_VERIFICATION',
  PROFILE_CREATION = 'PROFILE_CREATION',
  DASHBOARD = 'DASHBOARD'
}

export interface Project {
  id: string;
  name: string;
  capacity: string;
  location: string;
  imageUrl: string;
  date: string;
}

export interface UserProfile {
  businessName: string;
  contactPerson: string;
  mobile: string;
  gstNumber: string;
  experienceYears: number;
  services: string[];
  location: string;
  bio: string;
  projects?: Project[];
}

export interface AppState {
  step: OnboardingStep;
  user: Partial<UserProfile> | null;
  isLoading: boolean;
  error: string | null;
}
