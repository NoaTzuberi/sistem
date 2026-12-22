import { useCopy } from '@sistem/shared';
import { aiDraftCopy } from '../../copy';
import './AiTechnicalDetails.css';

interface AiTechnicalDetailsProps {
  /** The provider's sanitized reason — the server sends it to admins only. */
  text: string;
}

/** Admin-only: why the AI provider failed (Google's status + message), closed by default. */
export function AiTechnicalDetails({ text }: AiTechnicalDetailsProps) {
  const copy = useCopy(aiDraftCopy);
  return (
    <details className="ai-technical">
      <summary className="ai-technical-summary">{copy.training.technicalDetails}</summary>
      {/* Google's text is English: keep it left-to-right inside the Hebrew page. */}
      <code className="ai-technical-text" dir="ltr">
        {text}
      </code>
    </details>
  );
}
