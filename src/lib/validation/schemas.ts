import { z } from 'zod';

const trimmed = (max: number, label: string) =>
  z.string().trim().min(1, `${label} is required`).max(max, `${label} must be ${max} chars or less`);

const optionalTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .or(z.literal(''));

const optionalEmail = z
  .string()
  .trim()
  .max(255)
  .email('Invalid email address')
  .optional()
  .or(z.literal(''));

const phoneRegex = /^\+?[\d\s\-()]{6,20}$/;
const optionalPhone = z
  .string()
  .trim()
  .regex(phoneRegex, 'Invalid phone number')
  .optional()
  .or(z.literal(''));

const requiredPhone = z
  .string()
  .trim()
  .regex(phoneRegex, 'Invalid phone number');

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date')
  .optional()
  .or(z.literal(''));

// ---------- CRM ----------
export const customerSchema = z.object({
  name: trimmed(120, 'Company name'),
  contact_person: trimmed(120, 'Contact person'),
  phone: optionalPhone,
  email: optionalEmail,
  location: optionalTrimmed(200),
  status: z.enum(['Active', 'Inactive']),
});
export type CustomerInput = z.infer<typeof customerSchema>;

export const ticketSchema = z.object({
  customer_id: z.string().uuid().optional().or(z.literal('')),
  subject: trimmed(200, 'Subject'),
  status: trimmed(40, 'Status'),
  priority: trimmed(20, 'Priority'),
  category: trimmed(60, 'Category'),
  assignee: optionalTrimmed(120),
});

export const interactionSchema = z.object({
  customer_id: z.string().uuid().optional().or(z.literal('')),
  interaction_type: trimmed(40, 'Type'),
  subject: trimmed(200, 'Subject'),
  notes: optionalTrimmed(2000),
  duration_minutes: z
    .union([z.number().int().min(0).max(10000), z.literal('')])
    .optional(),
  assignee: optionalTrimmed(120),
});

export const orderItemSchema = z.object({
  item_name: trimmed(120, 'Item name'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
  unit_price: z.number().min(0, 'Price must be ≥ 0'),
  total_price: z.number().min(0),
});

export const newOrderSchema = z.object({
  customer_id: z.string().uuid('Customer is required'),
  total_amount: z.number().min(0),
  priority: trimmed(20, 'Priority'),
  expected_delivery: isoDate,
  notes: optionalTrimmed(2000),
  items: z.array(orderItemSchema).min(1, 'Add at least one item'),
});

export const updateOrderSchema = z.object({
  status: trimmed(40, 'Status'),
  priority: trimmed(20, 'Priority'),
  expected_delivery: isoDate,
  notes: optionalTrimmed(2000),
  total_amount: z.number().min(0, 'Total amount must be ≥ 0'),
});

// ---------- Compliance ----------
export const documentUploadSchema = z.object({
  type: trimmed(60, 'Document type'),
  chemical: trimmed(120, 'Chemical'),
  vehicle: trimmed(60, 'Vehicle'),
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expiry date is required'),
  fileName: trimmed(255, 'File'),
  fileSize: z
    .number()
    .max(20 * 1024 * 1024, 'File must be ≤ 20MB'),
});

export const documentRenewalSchema = z.object({
  newExpiryDate: z
    .date({ required_error: 'New expiry date is required' })
    .refine((d) => d > new Date(), 'Expiry must be in the future'),
});

// ---------- Fleet ----------
export const vehicleSchema = z.object({
  vehicleId: trimmed(40, 'Vehicle ID'),
  make: trimmed(40, 'Make'),
  model: trimmed(60, 'Model'),
  year: z
    .string()
    .optional()
    .refine((v) => !v || /^\d{4}$/.test(v), 'Year must be 4 digits')
    .refine(
      (v) => !v || (Number(v) >= 1980 && Number(v) <= new Date().getFullYear() + 1),
      'Year out of range',
    ),
  licensePlate: optionalTrimmed(20),
  vin: z
    .string()
    .trim()
    .max(40)
    .optional()
    .or(z.literal('')),
  fuelType: optionalTrimmed(20),
  capacityKg: z
    .string()
    .optional()
    .refine((v) => !v || (/^\d+$/.test(v) && Number(v) >= 0 && Number(v) <= 200000), 'Invalid capacity'),
  status: optionalTrimmed(40),
  currentLocation: optionalTrimmed(200),
  driverId: z.string().optional(),
});
export type VehicleInput = z.infer<typeof vehicleSchema>;

export const driverSchema = z.object({
  firstName: trimmed(60, 'First name'),
  lastName: trimmed(60, 'Last name'),
  phone: requiredPhone,
  email: optionalEmail,
  employeeId: optionalTrimmed(40),
  licenseNumber: optionalTrimmed(40),
  licenseExpiryDate: isoDate,
  hireDate: isoDate,
  status: trimmed(20, 'Status'),
  emergencyContactName: optionalTrimmed(120),
  emergencyContactPhone: optionalPhone,
});
export type DriverInput = z.infer<typeof driverSchema>;

// ---------- Helper ----------
export function flattenZodErrors<T extends Record<string, unknown>>(
  err: z.ZodError<T>,
): Partial<Record<keyof T, string>> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && !out[key]) out[key] = issue.message;
  }
  return out as Partial<Record<keyof T, string>>;
}
