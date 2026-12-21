import React from 'react';
import NutritionAnamnesePatientView from './NutritionAnamnesePatientView';

export default function NutritionAnamnesePublicPortal({ patientId, onExitPortal }) {
  return (
    <NutritionAnamnesePatientView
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
