import { createRoot } from 'react-dom/client';
import type { DoorCatalogModel } from '@/lib/doorCalculator';
import shellStyles from '@/components/layout/AppShell.module.css';
import '@/app/globals.css';
import '../door-wizard.css';
import { DoorCalculatorWizard } from '../DoorCalculatorWizard';

const model: DoorCatalogModel = {
  id: 'i1',
  name: 'Скандинавия',
  maker: 'Тандор',
  price: 9800,
  blades: [{ w: 800, from: 851, to: 940 }],
  section: 'inter',
};

const root = document.getElementById('root');
if (!root) throw new Error('#root missing');

createRoot(root).render(
  <div className={shellStyles.shell}>
    <aside className={shellStyles.sidebar} aria-hidden>
      Nav
    </aside>
    <div className={shellStyles.main}>
      <header className={shellStyles.topbar} data-cabinet-sticky-topbar>
        Кабинет партнёра
      </header>
      <main className={shellStyles.content}>
        <DoorCalculatorWizard context="lk" catalog={[model]} catalogLoad={{ status: 'ready' }} />
      </main>
      <footer className={shellStyles.shellFooter}>
        <span>Вы работаете от имени тест</span>
        <span className={shellStyles.shellFooterMuted}>RemCard PROF</span>
      </footer>
    </div>
  </div>,
);