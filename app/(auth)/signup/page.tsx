"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, Checkbox, Form, Input, message } from "antd";
import type { RegisterRole } from "@/types/auth";
import {
  LockOutlined,
  MailOutlined,
  PhoneOutlined,
  UserAddOutlined,
  UserOutlined,
} from "@ant-design/icons";

import AuthShell from "@/app/components/auth/AuthShell";
import styles from "@/app/components/auth/AuthForm.module.css";
import BirthDatePicker from "@/app/components/forms/BirthDatePicker";

import { registerUser, sendSignupCode } from "@/services/auth.service";

const manilaDateFormat = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Manila",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

type SignUpValues = {
  firstName: string;
  lastName: string;
  birthDate: string;
  email: string;
  contactNumber: string;
  password: string;
  confirmPassword: string;
  emailCode: string;
  acceptTerms: boolean;
};

export default function SignUpPage() {
  const router = useRouter();
  const [role, setRole] = useState<RegisterRole | null>(null);
  const [loading, setLoading] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();
  const [form] = Form.useForm<SignUpValues>();
  const [sendingCode, setSendingCode] = useState(false);
  const [codeSentTo, setCodeSentTo] = useState("");
  const email = Form.useWatch("email", form)?.trim().toLowerCase();

  const handleSendCode = async () => {
    try {
      const { email } = await form.validateFields(["email"]);
      const normalizedEmail = email.trim().toLowerCase();

      setSendingCode(true);
      await sendSignupCode(normalizedEmail);
      form.setFieldValue("emailCode", "");
      setCodeSentTo(normalizedEmail);
      messageApi.success("Verification code sent. Check your inbox.");
    } catch (error) {
      if (error instanceof Error) {
        messageApi.error(error.message);
      }
    } finally {
      setSendingCode(false);
    }
  };

  const handleSubmit = async (values: SignUpValues) => {
    if (!role || sendingCode) return;

    if (values.email.trim().toLowerCase() !== codeSentTo) {
      messageApi.error("Request a verification code for this email address.");
      return;
    }

    try {
      setLoading(true);

      const data = await registerUser({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        birthDate: values.birthDate,
        email: values.email.trim().toLowerCase(),
        contactNumber: values.contactNumber.trim(),
        password: values.password,
        emailCode: values.emailCode,
        role,
      });

      messageApi.success(
        data.message || "Account created successfully.",
      );

      const redirect = new URLSearchParams(window.location.search).get("redirect");
      const signInUrl = redirect?.startsWith("/join-league")
        ? `/signin?redirect=${encodeURIComponent(redirect)}`
        : "/signin";
      router.replace(signInUrl);
    } catch (error) {
      messageApi.error(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {contextHolder}

      <AuthShell
        eyebrow="Join the club"
        title={
          role === "player"
            ? "Create your player account"
            : role === "user"
              ? "Create your manager / coach account"
              : "Choose your account type"
        }
        description={
          role
            ? "Enter your details to create your Aramyaw BallClub account."
            : "How will you use Aramyaw BallClub?"
        }
      >
        {role ? (
          <Button
            className="mb-4"
            htmlType="button"
            disabled={loading}
            onClick={() => setRole(null)}
          >
            Change account type
          </Button>
        ) : (
          <div className="grid gap-4">
            <div>
              <Button block size="large" onClick={() => setRole("player")}>
                I’m a Player
              </Button>
              <p className="mt-2 text-sm">Join a team and register to play.</p>
            </div>

            <div>
              <Button block size="large" onClick={() => setRole("user")}>
                I’m a Manager / Coach
              </Button>
              <p className="mt-2 text-sm">Create a team and manage your roster.</p>
            </div>
          </div>
        )}

        <Form<SignUpValues>
          className={styles.form}
          layout="vertical"
          requiredMark={false}
          onFinish={handleSubmit}
          form={form}
          disabled={loading || sendingCode || !role}
          hidden={!role}
        >
          <Form.Item
            label="First name"
            name="firstName"
            rules={[
              {
                required: true,
                message: "Please enter your first name.",
              },
            ]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="Juan"
              autoComplete="given-name"
            />
          </Form.Item>

          <Form.Item
            label="Last name"
            name="lastName"
            rules={[
              {
                required: true,
                message: "Please enter your last name.",
              },
            ]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="Dela Cruz"
              autoComplete="family-name"
            />
          </Form.Item>

          <Form.Item
            name="birthDate"
            rules={[
              {
                required: true,
                pattern: /^\d{4}-\d{2}-\d{2}$/,
                message: "Please enter your full birthday.",
              },
            ]}
          >
            <BirthDatePicker
              label="Birthday"
              maxDate={manilaDateFormat.format(new Date())}
              required
              disabled={loading || sendingCode || !role}
            />
          </Form.Item>

          <Form.Item
            label="Email address"
            name="email"
            rules={[
              {
                required: true,
                message: "Please enter your email address.",
              },
              {
                type: "email",
                message: "Please enter a valid email address.",
              },
            ]}
          >
            <Input
              prefix={<MailOutlined />}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </Form.Item>
          <Form.Item>
            <Button
              htmlType="button"
              onClick={handleSendCode}
              loading={sendingCode}
            >
              {codeSentTo && email === codeSentTo ? "Resend code" : "Send code"}
            </Button>
          </Form.Item>

          <Form.Item
            label="Email verification code"
            name="emailCode"
            extra={
              codeSentTo && email === codeSentTo
                ? `Code sent to ${codeSentTo}. It expires in 10 minutes.`
                : "Send a code to your email address first."
            }
            rules={[
              {
                required: true,
                pattern: /^\d{6}$/,
                message: "Enter the six-digit code from your email.",
              },
            ]}
          >
            <Input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="Six-digit code"
            />
          </Form.Item>
          <Form.Item
            label="Contact number"
            name="contactNumber"
            rules={[
              {
                required: true,
                message: "Please enter your contact number.",
              },
              {
                pattern: /^09\d{9}$/,
                message: "Please enter a valid Philippine mobile number.",
              },
            ]}
          >
            <Input
              prefix={<PhoneOutlined />}
              placeholder="09XXXXXXXXX"
              autoComplete="tel"
              maxLength={11}
            />
          </Form.Item>

          <Form.Item
            label="Password"
            name="password"
            rules={[
              {
                required: true,
                message: "Please create a password.",
              },
              {
                min: 8,
                message: "Password must contain at least 8 characters.",
              },
            ]}
            hasFeedback
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="At least 8 characters"
              autoComplete="new-password"
            />
          </Form.Item>

          <Form.Item
            label="Confirm password"
            name="confirmPassword"
            dependencies={["password"]}
            hasFeedback
            rules={[
              {
                required: true,
                message: "Please confirm your password.",
              },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue("password") === value) {
                    return Promise.resolve();
                  }

                  return Promise.reject(
                    new Error("The two passwords do not match."),
                  );
                },
              }),
            ]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="Enter your password again"
              autoComplete="new-password"
            />
          </Form.Item>

          <Form.Item
            name="acceptTerms"
            valuePropName="checked"
            rules={[
              {
                validator: (_, checked) =>
                  checked
                    ? Promise.resolve()
                    : Promise.reject(
                        new Error(
                          "Please accept the terms to continue.",
                        ),
                      ),
              },
            ]}
          >
            <Checkbox className={styles.terms}>
              I agree to the <Link href="/terms">Terms</Link> and{" "}
              <Link href="/privacy">Privacy Policy</Link>.
            </Checkbox>
          </Form.Item>

          <Form.Item>
            <Button
              className={styles.submitButton}
              type="primary"
              htmlType="submit"
              block
              loading={loading}
              icon={!loading ? <UserAddOutlined /> : undefined}
            >
              Create account
            </Button>
          </Form.Item>
        </Form>

        <p className={styles.switchText}>
          Already have an account?{" "}
          <Link href="/signin">Sign in</Link>
        </p>
      </AuthShell>
    </>
  );
}
