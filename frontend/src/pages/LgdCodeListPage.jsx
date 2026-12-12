import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import CodeSnippet from '../components/CodeSnippet';
import lgdData from '../generated/lgd-code-list.json';

export default function LgdCodeListPage() {
  const [selectedState, setSelectedState] = useState('');
  const [childLevel, setChildLevel] = useState('none');
  const [childRows, setChildRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const abortRef = useRef(null);

  const visibleDistricts = useMemo(() => {
    if (!selectedState) return lgdData.districts;
    return lgdData.districts.filter((d) => d.state_code === selectedState);
  }, [selectedState]);

  async function loadChildren(stateCode, level) {
    setChildLevel(level);
    setError('');
    if (level === 'none' || !stateCode) {
      setChildRows([]);
      return;
    }
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    try {
      const endpoint = level === 'subdistricts' ? '/v1/subdistricts' : '/v1/blocks';
      const res = await fetch(`${endpoint}?state=${encodeURIComponent(stateCode)}`, { signal: ctrl.signal });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setChildRows([]);
        setError(json?.error?.message || `HTTP ${res.status}`);
        return;
      }
      setChildRows(Array.isArray(json.data) ? json.data : []);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'Failed to load live LGD rows.');
      }
    } finally {
      if (abortRef.current === ctrl) setLoading(false);
    }
  }

  return (
    <div className="page">
      <h1>LGD code list, district wise</h1>
      <p className="lede">
        Source: {lgdData.meta.source} (snapshot {lgdData.meta.source_date}), covering{' '}
        {lgdData.meta.row_counts.states} states/UTs and {lgdData.meta.row_counts.districts} districts. Village and
        gram panchayat codes are not included.
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end', marginBottom: 16 }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span>State / UT</span>
          <select
            value={selectedState}
            onChange={(e) => {
              const nextState = e.target.value;
              setSelectedState(nextState);
              if (childLevel !== 'none') {
                loadChildren(nextState, childLevel);
              }
            }}
          >
            <option value="">All {lgdData.meta.row_counts.states} States &amp; UTs</option>
            {lgdData.states.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} (LGD {s.code})
              </option>
            ))}
          </select>
        </label>

        {selectedState && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className={childLevel === 'subdistricts' ? 'btn btn-primary' : 'btn'}
              onClick={() => loadChildren(selectedState, childLevel === 'subdistricts' ? 'none' : 'subdistricts')}
            >
              {childLevel === 'subdistricts' ? 'Hide Sub-districts' : 'Load Sub-districts'}
            </button>
            <button
              type="button"
              className={childLevel === 'blocks' ? 'btn btn-primary' : 'btn'}
              onClick={() => loadChildren(selectedState, childLevel === 'blocks' ? 'none' : 'blocks')}
            >
              {childLevel === 'blocks' ? 'Hide Blocks' : 'Load Blocks'}
            </button>
          </div>
        )}
      </div>

      {error && <p role="alert">{error}</p>}

      {childLevel !== 'none' && selectedState && (
        <section style={{ marginBottom: 24 }}>
          <h2>{childLevel === 'subdistricts' ? 'Sub-districts (Tehsils)' : 'Development Blocks'}</h2>
          {loading ? (
            <p>Loading…</p>
          ) : (
            <table className="endpoint-table">
              <thead>
                <tr>
                  <th>LGD Code</th>
                  <th>Name</th>
                  <th>District Code</th>
                </tr>
              </thead>
              <tbody>
                {childRows.map((row) => (
                  <tr key={row.code}>
                    <td>
                      <span className="code-chip">{row.code}</span>
                    </td>
                    <td>{row.name}</td>
                    <td>{row.district_code}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      <h2>District LGD codes ({visibleDistricts.length})</h2>
      <table className="endpoint-table">
        <thead>
          <tr>
            <th>State / UT</th>
            <th>District</th>
            <th>District LGD Code</th>
          </tr>
        </thead>
        <tbody>
          {visibleDistricts.map((d) => (
            <tr key={`${d.state_code}-${d.code}`}>
              <td>{d.state_name}</td>
              <td>{d.name}</td>
              <td>
                <span className="code-chip">{d.code}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Use this as an API</h2>
      <p className="lede">Fetch state districts, sub-districts, or blocks directly as JSON without an API key.</p>
      <CodeSnippet path="/v1/districts?state=29" />
      <p>
        <Link to="/docs">Read /v1 documentation</Link>
      </p>
    </div>
  );
}
