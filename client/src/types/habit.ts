export interface Habit {
  id: number;
  user_id: number;
  title: string;
  start_date: string;
  relapse_count: number;
  created_at: string;
}

export interface HistoryItem {
  id: number;
  habit_id: number;
  title: string;
  relapse_date: string;
  created_at: string;
}
