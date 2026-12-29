import { Router } from 'express';
import { deleteBankItem, getBank, getBankItem, postBankDuplicate, postBankItem, putBankItem } from './workoutBank.controller';

// Mounted inside the coach router (/api/coach/workout-bank): auth + an active coach already checked.
export const workoutBankRouter = Router();

workoutBankRouter.get('/', getBank);
workoutBankRouter.post('/', postBankItem);
workoutBankRouter.get('/:id', getBankItem);
workoutBankRouter.put('/:id', putBankItem);
workoutBankRouter.delete('/:id', deleteBankItem);
workoutBankRouter.post('/:id/duplicate', postBankDuplicate);
