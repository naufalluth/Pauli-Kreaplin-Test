import { Suspense } from 'react';
import TestEngine from './TestEngine';
import './test.css';

export const metadata = {
  title: 'Test | Kraepelin & Pauli',
};

export default function TestPage() {
  return (
    <main className="test-main">
      <Suspense fallback={<div>Loading test...</div>}>
        <TestEngine />
      </Suspense>
    </main>
  );
}
