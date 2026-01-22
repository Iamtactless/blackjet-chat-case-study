import {
  createDatabaseClient,
  MainDrizzleTransactionScope,
  PaymentDrizzleTransactionScope,
} from '..';

export interface MultiDbTransactionContext {
  mainTx: MainDrizzleTransactionScope;
  paymentTx: PaymentDrizzleTransactionScope;
}

type MultiDbTransactionOptions =
  | {
      dbClient: Pick<ReturnType<typeof createDatabaseClient>, 'main' | 'payment'>;
      mainTx?: MainDrizzleTransactionScope;
      paymentTx?: PaymentDrizzleTransactionScope;
    }
  | {
      mainTx: MainDrizzleTransactionScope;
      paymentTx: PaymentDrizzleTransactionScope;
    };

export const executeMultiDbTransaction = async <T>(
  options: (() => MultiDbTransactionOptions) | MultiDbTransactionOptions,
  callback: (context: MultiDbTransactionContext) => Promise<T>,
): Promise<T> => {
  // Resolve options (support both function and direct object for backward compatibility)
  const resolvedOptions = typeof options === 'function' ? options() : options;

  if ('mainTx' in resolvedOptions && 'paymentTx' in resolvedOptions) {
    return await callback({
      mainTx: resolvedOptions.mainTx!,
      paymentTx: resolvedOptions.paymentTx!,
    });
  }

  return resolvedOptions.dbClient.main.getDb().transaction(async mainTx => {
    return resolvedOptions.dbClient.payment.getDb().transaction(async paymentTx => {
      return await callback({ mainTx, paymentTx });
    });
  });
};
