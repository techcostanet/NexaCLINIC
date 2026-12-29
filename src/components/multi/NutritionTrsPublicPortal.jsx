import React from 'react';
import NutritionTrsPatientView from './NutritionTrsPatientView';

export default function NutritionTrsPublicPortal({ patientId, onExitPortal }) {
  return (
    <NutritionTrsPatientView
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
