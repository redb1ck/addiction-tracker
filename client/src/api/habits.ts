import api from "./api";
import type { Habit, HistoryItem } from "../types/habit";

export const getHabits =
  async (userId: string): Promise<Habit[]> => {

    const response =
      await api.get(
        `/habits/${userId}`
      );

    return response.data;
  };

export const createHabit =
  async (
    user_id: string,
    title: string,
    start_date: string
  ): Promise<Habit> => {

    const response =
      await api.post(
        "/habits",
        {
          user_id,
          title,
          start_date,
        }
      );

    return response.data;
  };

export const deleteHabit =
  async (id: number) => {

    const response =
      await api.delete(
        `/habits/${id}`
      );

    return response.data;
  };

export const relapseHabit =
  async (
    id: number
  ) => {

    const response =
      await api.put(
        `/habits/${id}/relapse`
      );

    return response.data;
  };

export const getHistory =
  async (userId: string): Promise<HistoryItem[]> => {

    const response =
      await api.get(
        `/history/${userId}`
      );

    return response.data;
  };
