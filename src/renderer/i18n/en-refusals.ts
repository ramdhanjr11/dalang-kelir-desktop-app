import type { RefusalReason } from '../../shared/api';

/** Why something was refused, and what to do about it. */
export const refusals: Record<RefusalReason, string> = {
  not_allowed: 'This task cannot move there now. Its status may have just changed.',
  waits_for_other: 'This task waits for another one. Finish that one first.',
  not_found: 'This no longer exists. It may have just changed.',
  name_taken: 'Another project already has that name. Choose a different one.',
  folder_missing: 'That folder does not exist. Choose another one.',
  limit_reached: 'All places for agents are taken. Pause one or wait until it is done.',
  daily_limit:
    'The daily limit of this project is used up or promised to agents that work now. Raise it in Rules, or wait.',
  no_repository:
    'Agents need a Git repository with at least one commit in the project folder. Create one, then try again.',
  no_git:
    'Git is not installed on this computer, and agents need it. Install it from git-scm.com, open Dalang Kelir again, then try again.',
  no_git_name:
    'Git does not know your name yet, so the work of an agent could not be saved. In a terminal, run git config --global user.name "Your name" and git config --global user.email "you@example.com". Then try again.',
  no_terminal: 'No terminal could be opened. Check that PowerShell works on this computer.',
  no_claude: 'Claude Code is missing from this app. Install Dalang Kelir again.',
  signed_out: 'Claude is signed out. Choose “Change account” and sign in there, then try again.',
  in_terminal: 'This conversation is open in Claude Code. Go back to the chat first.',
  vault_locked: 'The Vault is locked. Unlock it first.',
  account_name_taken: 'Another account already has that name. Choose a different one.',
  other_account: 'This token belongs to another account. Connect that one separately.',
  key_refused: 'The service did not accept this token. Check that you copied all of it.',
  server_refused:
    'The server did not let this account in. Check the username and that your public key is on the server.',
  server_changed:
    'The server shows another fingerprint than the one you confirmed. Ask your hosting provider before you go on.',
  no_connection: 'The service could not be reached. Check the internet connection and try again.',
  no_repository_there:
    'The folder of this project has no repository at this service. Add one as the remote “origin” first.',
  no_encryption:
    'This computer cannot encrypt keys right now, so nothing was saved. Restart it and try again.',
  wrong_password: 'The password is wrong, or the file is damaged.',
  other_computer: 'The agents of this project run on another computer. Do this there.',
  key_missing: 'The key of this account is not on this computer. Add it in the Vault.',
  no_issue_account: 'No account in this project may read issues. Allow one in the Vault.',
  issues_refused:
    'The service refused. Check that the token may read the issues of this repository.',
  sync_first:
    'Another computer may have gone on with this project. Unlock the Vault, then let Computers sync first.',
  push_failed:
    'The work could not be pushed, so nothing has moved. Check that the project has a remote named origin and that Git is signed in.',
  fetch_failed:
    'The work could not be fetched. Check the internet connection and that Git is signed in here.',
  other_repository:
    'This folder has none of the work that was pushed. Choose the folder of this project, with the same repository.',
  google_offline: 'Google Drive did not answer. Check the internet connection and try again.',
  google_signed_out: 'Google ended the sign-in. Sign in again.',
  google_refused:
    'Google said no. Sign in again and allow Dalang Kelir to use its own files in Google Drive.',
  secret_refused: 'Google did not accept this code. Check that you copied all of it.',
  sign_in_stopped: 'The sign-in was stopped before it was finished. Nothing was changed.',
  sync_exists:
    'This Google account already has data of Dalang Kelir. Choose “I have a recovery key” instead. If the key is lost, delete the folder “Dalang Kelir” in Google Drive and start again.',
  sync_missing:
    'This Google account has no data of Dalang Kelir. Sign in with the account that the other computer uses.',
  bad_recovery_key: 'This is not a complete recovery key. Copy it again.',
  other_recovery_key:
    'This recovery key is no longer used. Copy the newest one on another computer.',
  not_a_backup: 'This file is not a backup that this version can read.',
  still_working: 'Someone is still working in this project. Pause the agents first.',
  work_elsewhere:
    'Tasks that are not finished have work in the old folder, and this one does not know it. Choose the folder with the same repository, or finish those tasks first.',
  work_changed:
    'The work has changed since you looked at it, so nothing was added. Look at the changes again.',
  project_in_the_way:
    'Your project folder has files that are not saved in Git and that this work also changes, or an unfinished merge. Nothing was changed. Commit or put away your own changes, then try again.',
  failed: 'That did not work and nothing was changed. Try again.',
};
