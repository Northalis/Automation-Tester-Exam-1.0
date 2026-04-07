// @ts-check
import { test, expect } from "@playwright/test";

const BASE_URL = "https://portal.uat.gofive.co.th/Register/empeo";

const FIXED_DATA = {
  phone: "0967690708",
  otp: "123456",
  promoCode: "FREE15DAY",
};

function buildUniqueData() {
  const suffix = String(Date.now()).slice(-4);
  return {
    companyName: `Internship QA ${suffix}`,
    email: `intern${suffix}@qa-${suffix}.com`,
    firstName: "Intern",
    lastName: "Tester",
  };
}

async function openRegistration(page) {
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
  await expect(
    page.getByTestId("button_submit_registration_try_for_free"),
  ).toBeVisible();
}

async function selectDropdownValue(page, dropdownTestId, optionText) {
  await page.getByTestId(dropdownTestId).click();
  await page.getByText(optionText, { exact: true }).click();
}

async function ensureTermsAccepted(page) {
  const termsCheckbox = page.getByTestId(
    "input_checkbox_registration_checkbox",
  );
  const checked = await termsCheckbox.isChecked().catch(() => false);
  if (!checked) {
    await termsCheckbox.click({ force: true });
  }

  const checkedAfterClick = await termsCheckbox.isChecked().catch(() => false);
  if (!checkedAfterClick) {
    await termsCheckbox.evaluate((el) => {
      el.checked = true;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }
}

async function fillRegistrationForm(
  page,
  data,
  phoneNumber = FIXED_DATA.phone,
) {
  await page.getByTestId("input_radio_registration_company_others").click();
  await page
    .getByTestId("input_textfield_input_register_company_name")
    .fill(data.companyName);

  await selectDropdownValue(
    page,
    "dropdown_selection_registration_company_type",
    "บริการ",
  );
  await selectDropdownValue(
    page,
    "dropdown_selection_registration_user_amount",
    "1-20",
  );

  await page
    .getByTestId("input_textfield_input_registration_email")
    .fill(data.email);
  await page
    .getByTestId("input_textfield_input_register_first_name")
    .fill(data.firstName);
  await page
    .getByTestId("input_textfield_input_register_last_name")
    .fill(data.lastName);
  await page.locator("#phone").fill(phoneNumber);
}

async function applyPromoCode(page, code) {
  await page.getByText("ใช้โค้ดส่วนลด").click();
  await page.getByTestId("input_text_registration_coupon_code").fill(code);
  await page.getByTestId("input_button_registration_btn_apply").click();
}

async function fillOtp(page, otp) {
  await page.locator("input.otp-input").first().click();
  await page.keyboard.press("Control+A");
  await page.keyboard.press("Backspace");
  await page.keyboard.type(otp, { delay: 50 });
}

async function verifyOtpAndGetResponse(page, otp) {
  const verifyOtpResponsePromise = page.waitForResponse((response) => {
    return (
      response.url().includes("/api/v2/register/verify-otp") &&
      response.request().method() === "POST"
    );
  });

  await fillOtp(page, otp);
  await page.getByTestId("button_button_registration_verify").click();

  const verifyOtpResponse = await verifyOtpResponsePromise;
  const verifyOtpBody = await verifyOtpResponse.json();

  return { verifyOtpResponse, verifyOtpBody };
}

async function submitAndWaitForOtp(page) {
  const submitButton = page.getByTestId(
    "button_submit_registration_try_for_free",
  );
  const duplicateDomainMessage = page.getByText("โดเมนนี้มีบัญชีใช้งานแล้ว", {
    exact: false,
  });

  await submitButton.click();

  const outcome = await Promise.race([
    page
      .waitForResponse(
        (response) =>
          /\/api\/v2\/register(?:\?|$)/.test(response.url()) &&
          response.request().method() === "POST",
        { timeout: 30000 },
      )
      .then((response) => ({ type: "register-response", response })),
    duplicateDomainMessage
      .waitFor({ state: "visible", timeout: 30000 })
      .then(() => ({ type: "duplicate-domain" })),
  ]);

  if (outcome.type === "duplicate-domain") {
    throw new Error(
      "Registration blocked: email domain already has an account in UAT.",
    );
  }

  const registerResponse = outcome.response;
  const registerBody = await registerResponse.json();

  expect(registerResponse.status()).toBe(200);
  if (registerBody?.status?.code !== 1000 || !registerBody?.data?.token) {
    throw new Error(
      `Register API did not open OTP. code=${registerBody?.status?.code}, desc=${registerBody?.status?.description}`,
    );
  }

  await expect(
    page.getByText("โปรดกรอกรหัส OTP", { exact: false }),
  ).toBeVisible({ timeout: 20000 });
}

test.describe.configure({ mode: "serial" });

test.describe("empeo registration", () => {
  test("shows required field errors on empty submit", async ({ page }) => {
    await openRegistration(page);

    await page.getByTestId("button_submit_registration_try_for_free").click();

    await expect(page.getByText("กรุณากรอกอีเมล")).toBeVisible();
    await expect(page.getByText("กรุณากรอกชื่อ")).toBeVisible();
    await expect(page.getByText("กรุณากรอกนามสกุล")).toBeVisible();
    await expect(page.getByText("กรุณากรอกเบอร์โทรศัพท์มือถือ")).toBeVisible();
    await expect(
      page.getByText(
        "กรุณารับทราบนโยบายความเป็นส่วนตัว และข้อกำหนดและเงื่อนไขการใช้งาน",
      ),
    ).toBeVisible();
  });

  test("validates invalid phone number format", async ({ page }) => {
    await openRegistration(page);
    await fillRegistrationForm(page, buildUniqueData(), "099");
    await ensureTermsAccepted(page);

    await page.getByTestId("button_submit_registration_try_for_free").click();
    await expect(page.getByText("รูปแบบเบอร์โทรศัพท์ไม่ถูกต้อง")).toBeVisible();
  });

  test("validates invalid email format", async ({ page }) => {
    await openRegistration(page);

    const invalidEmailData = buildUniqueData();
    invalidEmailData.email = "intern-invalid-email";

    await fillRegistrationForm(page, invalidEmailData, FIXED_DATA.phone);
    await ensureTermsAccepted(page);

    await page.getByTestId("button_submit_registration_try_for_free").click();
    await expect(page.locator("body")).toContainText(
      /กรุณาใส่อีเมลที่ถูกต้อง|รูปแบบอีเมลไม่ถูกต้อง|อีเมลไม่ถูกต้อง|invalid email/i,
    );
  });

  test("validates invalid promo code", async ({ page }) => {
    await openRegistration(page);
    await applyPromoCode(page, "INVALIDCODE");

    await expect(page.getByText("คูปองโค้ดไม่ถูกต้อง")).toBeVisible();
  });

  test("accepts valid promo code", async ({ page }) => {
    await openRegistration(page);
    await applyPromoCode(page, FIXED_DATA.promoCode);

    await expect(
      page.getByTestId("input_text_registration_coupon_code"),
    ).toHaveValue(FIXED_DATA.promoCode);
    await expect(page.locator("body")).not.toContainText("คูปองโค้ดไม่ถูกต้อง");
  });

  test("successful registration with valid data", async ({ page }) => {
    test.setTimeout(120000);

    await openRegistration(page);
    await fillRegistrationForm(page, buildUniqueData(), FIXED_DATA.phone);
    await ensureTermsAccepted(page);

    await submitAndWaitForOtp(page);
    await expect(
      page.getByText("โปรดกรอกรหัส OTP", { exact: false }),
    ).toBeVisible();
  });

  test("OTP verification flow with FIXED_DATA otp", async ({ page }) => {
    test.setTimeout(120000);

    await openRegistration(page);
    await fillRegistrationForm(page, buildUniqueData(), FIXED_DATA.phone);
    await ensureTermsAccepted(page);
    await submitAndWaitForOtp(page);

    const { verifyOtpResponse, verifyOtpBody } = await verifyOtpAndGetResponse(
      page,
      FIXED_DATA.otp,
    );

    expect(verifyOtpResponse.status()).toBe(200);
    expect(verifyOtpBody?.status?.code).toBe(1000);
  });

  test("successful registration reaches OTP, handles invalid OTP, and allows resend", async ({
    page,
  }) => {
    test.setTimeout(120000);

    await openRegistration(page);
    await fillRegistrationForm(page, buildUniqueData(), FIXED_DATA.phone);
    await ensureTermsAccepted(page);

    await submitAndWaitForOtp(page);
    await expect(
      page.getByText("โปรดกรอกรหัส OTP", { exact: false }),
    ).toBeVisible();

    const { verifyOtpResponse, verifyOtpBody } = await verifyOtpAndGetResponse(
      page,
      "000000",
    );

    expect(verifyOtpResponse.status()).toBe(200);
    expect(verifyOtpBody.status.code).toBe(4001);

    await page
      .getByTestId("button_button_registration_otp_resend")
      .waitFor({ timeout: 45000 });
    await page.getByTestId("button_button_registration_otp_resend").click();
    await expect(
      page.getByText("รับ OTP ใหม่อีกครั้งได้ใน", { exact: false }),
    ).toBeVisible();
  });

  test("reused promo code edge case (optional if used code is available)", async ({
    page,
  }) => {
    test.skip(
      !process.env.USED_PROMO_CODE,
      "Set USED_PROMO_CODE in environment to run this scenario.",
    );

    await openRegistration(page);
    await applyPromoCode(page, process.env.USED_PROMO_CODE);
    await expect(page.locator("body")).toContainText(
      /คูปอง|โค้ด|ไม่ถูกต้อง|ถูกใช้แล้ว/,
    );
  });
});
