export const formatMoney = (
  amount: number | string,
  options?: {
    replaceZeroWith?: string;
    minimumFractionDigits?: number;
    maximumFractionDigits?: number;
  },
) => {
  const minimumFractionDigits = options?.minimumFractionDigits || 0;
  const maximumFractionDigits = options?.maximumFractionDigits || 2;

  if (options?.replaceZeroWith && Number(amount) === 0) {
    return options.replaceZeroWith;
  }

  const formattedValue = new Intl.NumberFormat('en-US', {
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(Number(amount));

  return formattedValue;
};
