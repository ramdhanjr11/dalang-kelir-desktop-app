import type { Board, PendingAction, Task } from '../../../shared/board';
import type { Language } from '../../i18n/language';

/** English, then Indonesian. */
type Translated = readonly [string, string];

interface SampleTask extends Omit<Task, 'title' | 'description' | 'pendingAction'> {
  title: Translated;
  description: Translated;
  pendingAction?: Record<Exclude<keyof PendingAction, 'command'>, Translated> & {
    command: string;
  };
}

const STORE = 'online-store';

const sampleTasks: SampleTask[] = [
  {
    id: '1',
    title: ['Blurry product images on mobile', 'Gambar produk buram di HP'],
    description: [
      'Small images are stretched on phone screens.',
      'Gambar kecil diperbesar di layar HP.',
    ],
    status: 'issue',
    priority: 'high',
    source: { kind: 'local', by: 'Srikandi' },
  },
  {
    id: '2',
    title: ['Order email sent twice', 'Email pesanan terkirim dua kali'],
    description: [
      'Buyers get two emails for one order.',
      'Pembeli menerima dua email untuk satu pesanan.',
    ],
    status: 'issue',
    priority: 'medium',
    source: { kind: 'github', number: 128, repository: STORE },
  },
  {
    id: '3',
    title: ['App crashes when the cart is empty', 'Aplikasi tertutup saat keranjang kosong'],
    description: [
      'It happens after the last item is removed.',
      'Terjadi setelah barang terakhir dihapus.',
    ],
    status: 'issue',
    priority: 'high',
    source: { kind: 'gitlab', number: 42, repository: 'store-app' },
  },
  {
    id: '4',
    title: ['End-to-end tests', 'Tes menyeluruh'],
    description: [
      'Test sign-in, cart and payment from start to finish.',
      'Menguji login, keranjang, dan pembayaran dari awal sampai akhir.',
    ],
    status: 'todo',
    priority: 'high',
    source: { kind: 'local', by: 'Dalang' },
    waitsFor: '6',
  },
  {
    id: '5',
    title: ['Filter products by category', 'Filter produk per kategori'],
    description: [
      'Buyers can narrow products down by category.',
      'Pembeli bisa menyaring produk berdasarkan kategori.',
    ],
    status: 'todo',
    priority: 'medium',
    source: { kind: 'github', number: 117, repository: STORE },
  },
  {
    id: '6',
    title: ['Google sign-in', 'Login Google'],
    description: [
      'Connects Google accounts to customer records.',
      'Menghubungkan akun Google ke data pelanggan.',
    ],
    status: 'running',
    priority: 'high',
    source: { kind: 'github', number: 112, repository: STORE },
    agent: 'Bima',
    steps: { done: 3, total: 5 },
  },
  {
    id: '7',
    title: ['Checkout page', 'Halaman checkout'],
    description: ['A shorter, clearer checkout.', 'Checkout yang lebih singkat dan jelas.'],
    status: 'needs_you',
    priority: 'high',
    source: { kind: 'local', by: 'Dalang' },
    agent: 'Srikandi',
    steps: { done: 5, total: 5 },
    pendingAction: {
      question: ['Push 6 files to GitHub?', 'Push 6 file ke GitHub?'],
      approveText: ['Approve push', 'Setujui push'],
      effect: [
        'Creates the branch new-checkout in the online-store repository.',
        'Membuat branch new-checkout di repositori online-store.',
      ],
      command: 'git push origin new-checkout',
    },
  },
];

/** Stands in for saved data until the Board is connected to it. */
export function createSampleBoard(language: Language): Board {
  const say = ([en, id]: Translated) => (language === 'en' ? en : id);
  const translate = ({ pendingAction, ...task }: SampleTask): Task => ({
    ...task,
    title: say(task.title),
    description: say(task.description),
    ...(pendingAction && {
      pendingAction: {
        question: say(pendingAction.question),
        approveText: say(pendingAction.approveText),
        effect: say(pendingAction.effect),
        command: pendingAction.command,
      },
    }),
  });
  return {
    projectName: say(['Online store', 'Toko online']),
    archivedCount: 7,
    agentLimit: 3,
    tasks: sampleTasks.map(translate),
  };
}
