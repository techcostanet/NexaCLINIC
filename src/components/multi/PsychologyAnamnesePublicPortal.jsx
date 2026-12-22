import React from 'react';
import PsychologyAnamnesePatientView from './PsychologyAnamnesePatientView';

export default function PsychologyAnamnesePublicPortal({ patientId, onExitPortal }) {
  return (
    <PsychologyAnamnesePatientView
      patientId={patientId}
      standalone={true}
      onFinished={() => {
        if (onExitPortal) {
          onExitPortal();
        }
      }}
    />
  );
}

