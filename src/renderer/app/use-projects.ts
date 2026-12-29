import { useState } from 'react';
import { useLoaded } from './use-loaded';

const STORAGE_KEY = 'project';
const load = () => window.dalang.listProjects();

/** Every project and the one that is open. This computer remembers which one that was. */
export function useProjects() {
  const { state, refresh } = useLoaded(load);
  const [chosen, setChosen] = useState(() => localStorage.getItem(STORAGE_KEY));
  const projects = state.status === 'ready' ? state.value : [];
  const open = (projectId: string) => {
    localStorage.setItem(STORAGE_KEY, projectId);
    setChosen(projectId);
  };
  return {
    status: state.status,
    projects,
    current: projects.find(({ id }) => id === chosen) ?? projects[0],
    open,
    refresh,
  };
}
export type ProjectsState = ReturnType<typeof useProjects>;
