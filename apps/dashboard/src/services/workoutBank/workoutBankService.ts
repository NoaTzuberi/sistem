import { createWorkoutBankApi } from '@sistem/api-client';
import { apiClient } from '../api/apiClient';

export const { listBank, getBankTemplate, saveToBank, duplicateBankTemplate, updateBankTemplate, deleteBankTemplate, setBankStatus } =
  createWorkoutBankApi(apiClient);
