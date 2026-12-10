import React from 'react';
import { useParams } from 'react-router-dom';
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
    <div className="cm-cert-page">
      <PageState loading={loading} error={error} onRetry={reload} dark />
      {data && (
        <div className="cm-cert">
          <p className="cm-cert-brand">Code Master</p>
          <h1>Certificate of Completion</h1>
          <p>This certifies that</p>
          <h2>{data.holder}</h2>
          <p>has successfully completed the course</p>
          <h3>{data.course}</h3>
          <p>with an overall score of <b>{data.score}%</b> on {fmtDate(data.issued_at)}.</p>
          <small>Verification code: {data.code}</small>
          <div className="cm-actions cm-noprint"><button className="cm-btn" onClick={() => window.print()}>🖨 Print / Save as PDF</button></div>
        </div>
      )}
    </div>
  );
}
