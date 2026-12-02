"use client";

import { useState } from "react";
import { money, shortDate } from "@/lib/format";
import type { Classification, Transaction } from "@/lib/types";

const PAGE_SIZE = 25;

interface Props {
  transactions: Transaction[];
  onClassify: (id: string, classification: Classification) => void;
}

export default function TransactionTable({ transactions, onClassify }: Props) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? transactions : transactions.slice(0, PAGE_SIZE);

  return (
    <section className="panel">
      <h2>Transactions</h2>
      <p className="panel__sub">Change the type of any purchase and it's remembered from then on.</p>
      {transactions.length === 0 ? (
        <p className="empty">No transactions in this period.</p>
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Merchant</th>
                  <th>Category</th>
                  <th className="num">Amount</th>
                  <th>Type</th>
                </tr>
              </thead>
              <tbody>
                {visible.map(t => (
                  <tr key={t.id} className={t.classification === "ignore" ? "is-ignored" : undefined}>
                    <td className="nowrap">{shortDate(t.date)}</td>
                    <td>
                      {t.merchant}
                      {t.pending && <span className="badge">Pending</span>}
                    </td>
                    <td className="muted">{t.category}</td>
                    <td className="num">{money(t.amount)}</td>
                    <td>
                      <select
                        aria-label={`Type for ${t.merchant} on ${t.date}`}
                        value={t.classification}
                        onChange={e => onClassify(t.id, e.target.value as Classification)}
                      >
                        <option value="need">Need</option>
                        <option value="want">Want</option>
                        <option value="ignore">Ignore</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {transactions.length > PAGE_SIZE && (
            <button className="link-button" onClick={() => setShowAll(v => !v)}>
              {showAll ? "Show fewer" : `Show all ${transactions.length}`}
            </button>
          )}
        </>
      )}
    </section>
  );
}
