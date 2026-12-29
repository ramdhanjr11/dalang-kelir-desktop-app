import { useEffect } from 'react';
import { awakeSettingsSchema, type AwakeSettings } from '../../shared/awake';

const STORAGE_KEY = 'awake';

/** Each computer has its own choice. A new project keeps the computer awake. */
function readChoice(): AwakeSettings {
  try {
    return awakeSettingsSchema.parse(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? ''));
  } catch {
    return { projectsOff: [] };
  }
}

export const readKeepsAwake = (projectId: string): boolean =>
  !readChoice().projectsOff.includes(projectId);

export function saveKeepsAwake(projectId: string, isOn: boolean): void {
  const others = readChoice().projectsOff.filter((id) => id !== projectId);
  const choice = { projectsOff: isOn ? others : [...others, projectId] };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(choice));
  void window.dalang.setAwake(choice);
}

/** Tells the main process at the start for which projects it may keep the computer awake. */
export function useAwakeChoice(): void {
  useEffect(() => {
    void window.dalang.setAwake(readChoice());
  }, []);
}
