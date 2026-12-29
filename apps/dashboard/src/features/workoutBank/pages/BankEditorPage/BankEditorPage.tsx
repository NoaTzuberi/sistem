import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { bankHomeEquipmentLabel, bankLevelLabel, bankLocationLabel, bankSubcategoryLabel, findWorkoutType, getActiveLanguage, useCopy, useLanguage } from '@sistem/shared';
import type { BankHomeEquipment, BankLevel, BankLocation, BankSubcategory, ExerciseFacts } from '@sistem/types';
import { ROUTES } from '../../../../app/config/routes';
import { Icon } from '../../../../components/common/Icon/Icon';
import { Select } from '../../../../components/common/Select/Select';
import { StateLine } from '../../../../components/common/StateLine/StateLine';
import { Toast } from '../../../../components/common/Toast/Toast';
import { useToast } from '../../../../hooks/useToast';
import { useUnsavedChangesGuard } from '../../../../hooks/useUnsavedChangesGuard';
import { LibrarySheet } from '../../../planBuilder/components/LibrarySheet/LibrarySheet';
import { WorkoutCard } from '../../../planBuilder/components/WorkoutCard/WorkoutCard';
import { addExerciseToWorkout } from '../../../planBuilder/planDraft';
import { useTrainingConfig } from '../../../trainingConfig/useTrainingConfig';
import { useBankEditor } from '../../hooks/useBankEditor';
import { workoutBankCopy } from '../../copy';
import './BankEditorPage.css';

const LOCATIONS: BankLocation[] = ['gym', 'home'];
const HOME_EQUIPMENT: BankHomeEquipment[] = ['none', 'home_gear'];
const SUBCATEGORIES: BankSubcategory[] = ['lower', 'upper', 'full_body', 'glutes', 'legs', 'core', 'back', 'aerobic'];
const LEVELS: BankLevel[] = ['any', 'beginner', 'experienced'];

/** Her own bank workout: its place in the bank (where / type / level) and the workout itself, in the builder's card. */
export function BankEditorPage() {
  const language = useLanguage();
  const copy = useCopy(workoutBankCopy);
  const { templateId } = useParams();
  const editor = useBankEditor(templateId);
  const config = useTrainingConfig();
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const { toastMessage, showToast } = useToast();
  useUnsavedChangesGuard(editor.isDirty, copy.editor.unsaved);
  const { workout, fields } = editor;

  function handleAdd(facts: ExerciseFacts): boolean {
    if (!workout) return false;
    editor.changeWorkout(addExerciseToWorkout(workout, facts, findWorkoutType(config, workout.workoutType)));
    return true;
  }

  async function handleSave() {
    if (await editor.save()) showToast(workoutBankCopy[getActiveLanguage()].editor.saved);
  }

  return (
    <div className="bank-editor">
      <Link className="bank-editor-back" to={ROUTES.WORKOUT_BANK}>
        <Icon name="chevron" size="sm" className="bank-editor-back-icon" />
        {copy.editor.back}
      </Link>
      <header className="bank-editor-head">
        <h1 className="bank-editor-title">{templateId ? copy.editor.editTitle : copy.editor.newTitle}</h1>
        <button className="bank-editor-save" type="button" disabled={!workout || editor.isSaving} onClick={() => void handleSave()}>
          {editor.isSaving ? copy.editor.saving : copy.editor.save}
        </button>
      </header>

      {editor.error && (
        <p className="bank-editor-error" role="alert">
          {editor.error}
        </p>
      )}

      {!workout ? (
        <StateLine error={editor.error} />
      ) : (
        <>
          <div className="bank-editor-fields">
            <label className="bank-editor-field">
              <span>{copy.editor.location}</span>
              <Select value={fields.location} onChange={(event) => editor.changeFields({ location: event.target.value as BankLocation })}>
                {LOCATIONS.map((id) => (
                  <option key={id} value={id}>
                    {bankLocationLabel(id, language)}
                  </option>
                ))}
              </Select>
            </label>
            {fields.location === 'home' && (
              <label className="bank-editor-field">
                <span>{copy.editor.homeEquipment}</span>
                <Select value={fields.homeEquipment} onChange={(event) => editor.changeFields({ homeEquipment: event.target.value as BankHomeEquipment })}>
                  {HOME_EQUIPMENT.map((id) => (
                    <option key={id} value={id}>
                      {bankHomeEquipmentLabel(id, language)}
                    </option>
                  ))}
                </Select>
              </label>
            )}
            <label className="bank-editor-field">
              <span>{copy.editor.type}</span>
              <Select value={fields.subcategory} onChange={(event) => editor.changeFields({ subcategory: event.target.value as BankSubcategory })}>
                {SUBCATEGORIES.map((id) => (
                  <option key={id} value={id}>
                    {bankSubcategoryLabel(id, language)}
                  </option>
                ))}
              </Select>
            </label>
            <label className="bank-editor-field">
              <span>{copy.editor.level}</span>
              <Select value={fields.level} onChange={(event) => editor.changeFields({ level: event.target.value as BankLevel })}>
                {LEVELS.map((id) => (
                  <option key={id} value={id}>
                    {bankLevelLabel(id, language)}
                  </option>
                ))}
              </Select>
            </label>
          </div>

          <WorkoutCard
            traineeId=""
            workout={workout}
            colorClass="workout-color-1"
            config={config}
            index={0}
            count={1}
            autoFocusTitle={!templateId}
            issues={editor.issues}
            onChange={editor.changeWorkout}
            onMove={() => undefined}
            onDuplicate={() => undefined}
            onRemove={() => undefined}
            onExerciseRemoved={() => undefined}
            onAddExercise={() => setIsLibraryOpen(true)}
          />
        </>
      )}

      <LibrarySheet isOpen={isLibraryOpen} onClose={() => setIsLibraryOpen(false)} traineeId="" targetTitle={workout?.title ?? ''} onAdd={handleAdd} />
      <Toast message={toastMessage} />
    </div>
  );
}
