/**
 * Contact form service — submits to Formz.
 * Set VITE_FORMZ_ENDPOINT in .env (or deployment dashboard) to activate.
 *
 * Endpoint format: https://api.useformz.com/f/YOUR_FORM_ID
 */

export interface EnquiryRequest {
  name: string;
  company: string;
  email: string;
  phone: string;
  projectType: string;
  location: string;
  area: string;
  message: string;
}

const FORMZ_ENDPOINT = import.meta.env.VITE_FORMZ_ENDPOINT as string | undefined;

/**
 * Submit a contact enquiry to Formz.
 * Throws an Error with a user-visible message on failure.
 */
export async function submitContact(data: EnquiryRequest): Promise<void> {
  if (!FORMZ_ENDPOINT) {
    throw new Error(
      "Contact form is not configured. Please set VITE_FORMZ_ENDPOINT.",
    );
  }

  const response = await fetch(FORMZ_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    let message = "Submission failed. Please try again.";
    try {
      const json = (await response.json()) as { message?: string; error?: string };
      message = json.message ?? json.error ?? message;
    } catch {
      // ignore parse errors
    }
    throw new Error(message);
  }
}
