import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import formatWhen from '../../formatWhen';

const money = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const LABEL = { TOPUP: 'Top-up', PURCHASE: 'Purchase', REFUND: 'Refund' };

const WalletLedger = ({ refreshKey = 0 }) => {
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let live = true;
    const load = async () => {
      try {
        const req = api.get('/api/wallet/transactions');
        const res = await (req || Promise.resolve());
        if (live && res && Array.isArray(res.data)) {
          setRows(res.data);
        }
      } catch (err) {
        /* the wallet still works without its history */
      }
    };
    load();
    const bump = () => load();
    window.addEventListener('tickettally:wallet', bump);
    return () => {
      live = false;
      window.removeEventListener('tickettally:wallet', bump);
    };
  }, [refreshKey]);

  if (!rows.length) {
    return null;
  }

  const shown = open ? rows : rows.slice(0, 5);

  return (
    <div className="ticket-list wallet-ledger">
      <h2>Wallet Activity</h2>
      <ul>
        {shown.map((row) => (
          <li key={row.id} className={`ledger-row ledger-${String(row.kind).toLowerCase()}`}>
            <span className="ledger-kind">{LABEL[row.kind] || row.kind}</span>
            <span className="ledger-ref">{row.reference}</span>
            <span className="ledger-when">{row.createdAt ? formatWhen(row.createdAt) : ''}</span>
            <span className="ledger-amount">
              {row.amount > 0 ? '+' : ''}
              {money.format(row.amount)}
            </span>
            <span className="ledger-balance">{money.format(row.balanceAfter || 0)}</span>
          </li>
        ))}
      </ul>
      {rows.length > 5 && (
        <button type="button" className="ghost-btn" onClick={() => setOpen((o) => !o)}>
          {open ? 'Show less' : `Show all ${rows.length}`}
        </button>
      )}
    </div>
  );
};

export default WalletLedger;
