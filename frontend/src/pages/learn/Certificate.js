import React from 'react';
import { LuPrinter } from 'react-icons/lu';
import { Link, useParams } from 'react-router-dom';
import { learning } from '../../api';
import { PageState } from '../../components/ui/PageState';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { fmtDate } from '../../utils/format';

/** Public, printable and verifiable certificate page. */
export default function Certificate() {
  const { code } = useParams();
  const { data, loading, error, reload } = useAsync(() => learning.verifyCertificate(code), [code]);
  useDocumentTitle('Certificate');
  return (
    <div className="cert-page">
      <PageState loading={loading} error={error} onRetry={reload} />
      {data && (
        <main className="cert" id="main">
          <p className="cert-brand">CodeMaster</p>
          <h1>Certificate of completion</h1>
          <p>This certifies that</p>
          <h2>{data.holder}</h2>
          <p>has completed the course</p>
          <h3>{data.course}</h3>
          <p>with an overall score of <b>{data.score}%</b> on {fmtDate(data.issued_at)}.</p>
          <small>Verification code: {data.code}</small>
          <div className="cluster no-print" style={{ justifyContent: 'center', marginTop: '1.5rem' }}>
            <button className="btn" onClick={() => window.print()}><LuPrinter aria-hidden="true" />Print or save as PDF</button>
            <Link className="btn btn-secondary" to="/home">Back to CodeMaster</Link>
          </div>
        </main>
      )}
    </div>
  );
}
