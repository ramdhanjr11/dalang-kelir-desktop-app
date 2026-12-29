import type { ReactNode } from 'react';
import { LoadMessage } from '../components/LoadMessage';
import { AgentScreen } from '../screens/agent/AgentScreen';
import { ComputersScreen } from '../screens/computers/ComputersScreen';
import { InboxScreen } from '../screens/inbox/InboxScreen';
import { ReportScreen } from '../screens/report/ReportScreen';
import { RulesScreen } from '../screens/rules/RulesScreen';
import { UsageScreen } from '../screens/usage/UsageScreen';
import { VaultScreen } from '../screens/vault/VaultScreen';
import { WelcomeScreen } from '../screens/welcome/WelcomeScreen';
import { WorkspaceScreen } from '../screens/workspace/WorkspaceScreen';
import styles from './Screens.module.css';
import type { Navigation } from './use-navigation';
import type { ProjectsState } from './use-projects';

interface ScreensProps {
  state: ProjectsState;
  navigation: Navigation;
}

/** Give it the project as key, so nothing of one project stays when another opens. */
export function Screens({ state, navigation }: ScreensProps) {
  const { status, projects, current, open, refresh } = state;
  const { screen, taskId } = navigation;
  const goToChat = () => {
    navigation.goTo('chat');
  };
  const page = (content: ReactNode) => <div className={styles['page']}>{content}</div>;
  if (status !== 'ready') return <LoadMessage status={status} onRetry={refresh} />;
  if (screen === 'vault') return page(<VaultScreen projects={projects} current={current} />);
  if (screen === 'computers') {
    const openVault = () => {
      navigation.goTo('vault');
    };
    return page(<ComputersScreen projects={projects} onOpenVault={openVault} />);
  }
  if (!current) return page(<WelcomeScreen onCreated={open} />);
  if (screen === 'report') return page(<ReportScreen projects={projects} />);
  if (screen === 'inbox') return <InboxScreen onOpen={open} />;
  if (screen === 'usage') return page(<UsageScreen />);
  if (screen === 'rules') return page(<RulesScreen project={current} onLeave={goToChat} />);
  if (screen === 'work' && taskId) {
    return page(<AgentScreen projectId={current.id} taskId={taskId} onLeave={goToChat} />);
  }
  return <WorkspaceScreen projectId={current.id} navigation={navigation} />;
}
