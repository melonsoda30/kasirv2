export const paymentTypes = [
  { value: "cash", label: "Tunai" },
  { value: "qris", label: "QRIS" },
  { value: "edc", label: "Kartu / EDC" },
  { value: "transfer", label: "Transfer" },
] as const;

export const feeTypes = [
  { value: "percent", label: "Percent (%)" },
  { value: "fixed", label: "Fixed (Rp)" },
];
