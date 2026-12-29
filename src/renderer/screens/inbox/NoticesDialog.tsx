import { useState } from 'react';
import { noticeKinds } from '../../../shared/notice';
import { readNoticeChoice, saveNoticeChoice } from '../../app/notice-settings';
import { CloseButton } from '../../components/CloseButton';
import { Dialog } from '../../components/Dialog';
import formStyles from '../../components/Form.module.css';
import { Segmented } from '../../components/Segmented';
import { useLanguage, useTexts } from '../../i18n/language';

/** What Windows may tell while the app is not in front. */
export function NoticesDialog({ onClose }: { onClose: () => void }) {
  const texts = useTexts().inbox.notices;
  const { language } = useLanguage();
  const [choice, setChoice] = useState(readNoticeChoice);
  return (
    <Dialog title={texts.title} onClose={onClose}>
      <div className={formStyles['form']}>
        <p>{texts.help}</p>
        {noticeKinds.map((kind) => (
          <div key={kind}>
            <p aria-hidden="true">{texts.kinds[kind]}</p>
            <Segmented
              label={texts.kinds[kind]}
              value={choice[kind] ? 'on' : 'off'}
              options={[
                { value: 'on', text: texts.on },
                { value: 'off', text: texts.off },
              ]}
              onChange={(value) => {
                const kinds = { ...choice, [kind]: value === 'on' };
                setChoice(kinds);
                saveNoticeChoice(kinds);
                void window.dalang.setNotices({ language, kinds });
              }}
            />
          </div>
        ))}
        <div className={formStyles['actions']}>
          <CloseButton>{texts.close}</CloseButton>
        </div>
      </div>
    </Dialog>
  );
}
