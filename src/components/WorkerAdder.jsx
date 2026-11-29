import { useState } from 'react';
import { UserPlus } from 'lucide-react';
import MicButton from './MicButton.jsx';
import { parseWorkerList } from '../lib/rules.js';
import { t } from '../lib/i18n.js';

const titleCase = (s) => s.trim().replace(/\s+/g, ' ').replace(/(^|\s)\S/g, (c) => c.toUpperCase());
// Shown in the voice field: "Ramesh 700, Suresh 650, Mohan 600"
const formatList = (list) => list.map((w) => `${w.name} ${w.wage}`).join(', ');

// Two ways to add workers: type one at a time, or speak a whole list.
// Used on the setup screen and in the "Add" sheet of an existing register.
export default function WorkerAdder({ existing, onAdd, status }) {
  const [name, setName] = useState('');
  const [wage, setWage] = useState('');
  const [heard, setHeard] = useState('');
  const [note, setNote] = useState('');

  const isTaken = (n) => existing.some((w) => w.name.toLowerCase() === n.toLowerCase());

  const addOne = () => {
    const n = titleCase(name);
    const amount = Number(wage);
    if (!n || !amount) return;
    if (isTaken(n)) { setNote(t('taken', { name: n })); return; }
    onAdd([{ name: n, wage: amount }]);
    setName('');
    setWage('');
    setNote(t('added_one', { name: n }));
  };

  const addFromVoice = (text) => {
    const list = parseWorkerList(text, existing);
    if (!list.length) {
      const all = parseWorkerList(text);
      setHeard(all.length ? formatList(all) : text);
      setNote(all.length ? t('all_taken') : t('need_name_wage'));
      return;
    }
    setHeard(formatList(list));
    onAdd(list);
    setNote(t('added_n', { n: list.length }));
  };

  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div className="input-row">
        <label style={{ flex: 1.6, display: 'grid', gap: 4 }}>
          <span className="small muted">{t('name')}</span>
          <input className="text-input" placeholder="Ramesh" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label style={{ flex: 1, display: 'grid', gap: 4 }}>
          <span className="small muted">{t('wage_rs')}</span>
          <input
            className="text-input" inputMode="numeric" placeholder="700" value={wage}
            onChange={(e) => setWage(e.target.value.replace(/[^\d]/g, ''))}
            onKeyDown={(e) => e.key === 'Enter' && addOne()}
          />
        </label>
      </div>
      <button className="btn btn-soft btn-block" disabled={!name.trim() || !Number(wage)} onClick={addOne}>
        <UserPlus size={18} /> {t('add')}
      </button>

      <div className="or"><span>{t('or')}</span></div>

      <div className="input-row">
        <input
          className="text-input"
          placeholder={t('voice_list_ph')}
          value={heard}
          onChange={(e) => setHeard(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addFromVoice(heard)}
        />
        <MicButton
          status={status}
          label={t('say_names')}
          names={existing.map((w) => w.name)}
          onPartial={setHeard}
          onText={addFromVoice}
        />
      </div>
      {note && <p className="small muted">{note}</p>}
    </div>
  );
}
