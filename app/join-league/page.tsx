"use client";

import { Suspense, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createTeam } from "@/services/team.service";
import { Alert, ConfigProvider, theme } from "antd";
import {
  ArrowLeftOutlined,
  CalendarOutlined,
  LoadingOutlined,
  LockOutlined,
  TeamOutlined,
  TrophyOutlined,
  UserOutlined,
} from "@ant-design/icons";
import {
  Button,
  Card,
  Checkbox,
  Col,
  Divider,
  Form,
  Input,
  Result,
  Row,
  Select,
  Space,
  Spin,
  Typography,
} from "antd";
import dayjs from "dayjs";
import DivisionAgeEligibility from "@/app/components/DivisionAgeEligibility";
import { getOpenSeasons, getSeasonById } from "@/services/season.service";
import { getAllDivisions } from "@/services/division.service";
import type { Season } from "@/types/season";
import type { Division } from "@/types/division";
import { AuthUser } from "@/types/auth";

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

interface TeamRegistrationValues {
  divisionId: string;
  teamName: string;
  barangay: string;
  coachFirstName: string;
  coachLastName: string;
  coachEmail: string;
  coachContactNumber: string;
  assistantCoach?: string;
  notes?: string;
  acceptedTerms: boolean;
}

function subscribeToUser(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener("auth-change", onChange);

  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("auth-change", onChange);
  };
}

function getSavedUser() {
  return localStorage.getItem("user");
}

function getServerUser() {
  return null;
}

export default function JoinLeaguePage() {
  return (
    <ConfigProvider theme={{ algorithm: theme.darkAlgorithm }}>
      <Suspense fallback={<Spin />}>
        <JoinLeagueRoute />
      </Suspense>
    </ConfigProvider>
  );
}

function JoinLeagueRoute() {
  const params = useSearchParams();
  const seasonId = params.get("seasonId");
  const divisionId = params.get("divisionId");

  return (
    <JoinLeagueContent
      key={params.toString()}
      seasonId={seasonId}
      divisionId={divisionId}
    />
  );
}

function JoinLeagueContent({
  seasonId,
  divisionId,
}: {
  seasonId: string | null;
  divisionId: string | null;
}) {
  const router = useRouter();
  const [form] = Form.useForm<TeamRegistrationValues>();
  const [season, setSeason] = useState<Season | null>(null);
  const [choices, setChoices] = useState<Season[]>([]);
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const query = new URLSearchParams();
  if (seasonId !== null) query.set("seasonId", seasonId);
  if (divisionId !== null) query.set("divisionId", divisionId);
  const redirect = encodeURIComponent(query.size ? `/join-league?${query}` : "/join-league");

  useEffect(() => {
    async function loadRegistrationDetails() {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("token");
        setAuthenticated(Boolean(token));

        if (!token) {
          return;
        }

        const candidates = seasonId === null
          ? await getOpenSeasons(token)
          : [(await getSeasonById(seasonId, token)).season];
        const openSeasons = candidates.filter((item) => item.status === "registration_open");

        if (divisionId === null && openSeasons.length > 1) {
          setChoices(openSeasons);
          return;
        }

        const cups = await Promise.all(
          openSeasons.map(async (item) => ({
            season: item,
            divisions: (await getAllDivisions(item._id, token)).filter(
              (division) => division.registrationEnabled,
            ),
          })),
        );
        const cup = divisionId === null
          ? cups[0]
          : cups.find((item) => item.divisions.some((division) => division._id === divisionId));

        if (cup && cup.divisions.length > 0) {
          setSeason(cup.season);
          setDivisions(cup.divisions);
        } else if (cup) {
          setError(`No divisions in ${cup.season.name} are open for registration.`);
        } else if (divisionId !== null && openSeasons.length > 0) {
          setError("The selected division is unavailable for registration.");
        }
      } catch (error) {
        setError(
          error instanceof Error
            ? error.message
            : "Failed to load league registration.",
        );
      } finally {
        setLoading(false);
      }
    }

    void loadRegistrationDetails();
  }, [seasonId, divisionId]);

  const savedUser = useSyncExternalStore(
    subscribeToUser,
    getSavedUser,
    getServerUser,
  );

  const initialCoachValues = useMemo(() => {
    if (!savedUser) return {};

    try {
      const user = JSON.parse(savedUser) as AuthUser;

      return {
        coachFirstName: user.firstName,
        coachLastName: user.lastName,
        coachEmail: user.email,
        coachContactNumber: user.contactNumber,
      };
    } catch {
      return {};
    }
  }, [savedUser]);

  const selectedDivisionId = Form.useWatch("divisionId", form);

  const selectedDivision = useMemo(
    () =>
      divisions.find(
        (division) => division._id === selectedDivisionId,
      ),
    [divisions, selectedDivisionId],
  );

  function handleSignIn() {
    router.push(`/signin?redirect=${redirect}`);
  }

  async function handleSubmit(values: TeamRegistrationValues) {
    if (!season) return;

    const token = localStorage.getItem("token");

    if (!token) {
      handleSignIn();
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      await createTeam(season._id, values, token);

      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Failed to submit team registration.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="join-league-page">
        <div className="join-league-loading">
          <Spin
            indicator={
              <LoadingOutlined
                style={{ fontSize: 40 }}
                spin
              />
            }
          />

          <Text>Loading league registration...</Text>
        </div>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main className="join-league-page">
        <div className="join-league-container">
          <Link href="/" className="join-back-link">
            <ArrowLeftOutlined />
            Back to home
          </Link>

          <Card className="join-state-card">
            <Result
              icon={<LockOutlined />}
              title="Sign in to register your team"
              subTitle="You need an Aramyaw account so you can manage your team, players, and registration status."
              extra={[
                <Button
                  key="signin"
                  type="primary"
                  size="large"
                  onClick={handleSignIn}
                >
                  Sign in to continue
                </Button>,

                <Link key="signup" href={`/signup?redirect=${redirect}`}>
                  <Button size="large">
                    Create an account
                  </Button>
                </Link>,
              ]}
            />
          </Card>
        </div>
      </main>
    );
  }

  if (!season) {
    return (
      <main className="join-league-page">
        <div className="join-league-container">
          <Link href="/" className="join-back-link">
            <ArrowLeftOutlined />
            Back to home
          </Link>

          <Card className="join-state-card">
            <Result
              icon={<TrophyOutlined />}
              title={choices.length > 0 ? "Choose a cup" : error ? "Registration unavailable" : "Registration is currently closed"}
              subTitle={choices.length > 0 ? "Select the cup you want to register for." : error || (
                seasonId === null
                  ? "There is no season accepting team registrations right now."
                  : "This cup is no longer accepting team registrations."
              )}
              extra={
                choices.length > 0 ? choices.map((choice) => (
                  <Button
                    key={choice._id}
                    type="primary"
                    size="large"
                    onClick={() => router.push(`/join-league?seasonId=${encodeURIComponent(choice._id)}`)}
                  >
                    {choice.name}
                  </Button>
                )) : <Link href={seasonId !== null || divisionId !== null ? "/join-league" : "/#leagues"}>
                  <Button type="primary" size="large">
                    {seasonId !== null || divisionId !== null ? "See open cups" : "Return to homepage"}
                  </Button>
                </Link>
              }
            />
          </Card>
        </div>
      </main>
    );
  }

  if (submitted) {
    return (
      <main className="join-league-page">
        <div className="join-league-container">
          <Card className="join-state-card">
            <Result
              status="success"
              title="Team registration submitted 🏀"
              subTitle={`Your registration for ${season.name} is pending review. You can check its status on your manager dashboard.`}
              extra={
                <Link href="/manager">
                  <Button type="primary" size="large">
                    View my teams
                  </Button>
                </Link>
              }
            />
          </Card>
        </div>
      </main>
    );
  }

  return (
    <main className="join-league-page">
      <div className="join-league-container">
        <Link href="/" className="join-back-link">
          <ArrowLeftOutlined />
          Back to home
        </Link>

        <header className="join-league-header">
          <div>
            <Text className="join-league-kicker">
              Team registration
            </Text>

            <Title level={1}>
              Join the next
              <br />
              <em>Aramyaw league.</em>
            </Title>

            <Paragraph>
              Submit your team information below. Players can be added
              after the initial registration has been accepted.
            </Paragraph>
          </div>

          <div className="join-league-number">
            <span>EST.</span>
            <strong>2018</strong>
            <small>TACLOBAN</small>
          </div>
        </header>

        <section className="join-season-card">
          <div className="join-season-icon">
            <TrophyOutlined />
          </div>

          <div className="join-season-details">
            <span className="join-status">
              Registration open
            </span>

            <Title level={3}>{season.name}</Title>

            {season.description && (
              <Paragraph>{season.description}</Paragraph>
            )}
          </div>

          <div className="join-season-deadline">
            <CalendarOutlined />

            <div>
              <Text>Registration deadline</Text>

              <strong>
                {dayjs(season.registrationClosesAt).format(
                  "MMMM D, YYYY",
                )}
              </strong>
            </div>
          </div>
        </section>

        {error && (
          <Alert
            className="join-error"
            type="error"
            title="Registration information"
            description={error}
            showIcon
            closable
            onClose={() => setError("")}
          />
        )}

        <Form<TeamRegistrationValues>
          form={form}
          initialValues={{ ...initialCoachValues, divisionId: divisionId ?? undefined }}
          layout="vertical"
          requiredMark="optional"
          onFinish={handleSubmit}
          scrollToFirstError
        >
          <Card className="join-form-card">
            <div className="join-form-heading">
              <span>01</span>

              <div>
                <Title level={3}>League division</Title>
                <Text>
                  Select the division your team wants to join.
                </Text>
              </div>
            </div>

            <Form.Item
              name="divisionId"
              label="Division"
              rules={[
                {
                  required: true,
                  message: "Please select a division.",
                },
              ]}
            >
              <Select
                size="large"
                placeholder="Select a division"
                options={divisions.map((division) => ({
                  value: division._id,
                  label: division.name,
                }))}
                notFoundContent="No divisions are available."
              />
            </Form.Item>

            {selectedDivision && (
              <Alert
                type="info"
                showIcon
                icon={<TeamOutlined />}
                title={selectedDivision.name}
                description={
                  <Space orientation="vertical" size={2}>
                    {selectedDivision.description && (
                      <Text>{selectedDivision.description}</Text>
                    )}

                    <Text type="secondary">
                      Roster requirement: {selectedDivision.minPlayers}–
                      {selectedDivision.maxPlayers} players
                    </Text>

                    <DivisionAgeEligibility
                      minAge={selectedDivision.minAge}
                      maxAge={selectedDivision.maxAge}
                      ageCutoffDate={selectedDivision.ageCutoffDate}
                    />
                  </Space>
                }
              />
            )}
          </Card>

          <Card className="join-form-card">
            <div className="join-form-heading">
              <span>02</span>

              <div>
                <Title level={3}>Team information</Title>
                <Text>
                  Tell us which team you are registering.
                </Text>
              </div>
            </div>

            <Row gutter={16}>
              <Col xs={24} md={12}>
                <Form.Item
                  name="teamName"
                  label="Team name"
                  rules={[
                    {
                      required: true,
                      message: "Please enter the team name.",
                    },
                    {
                      min: 2,
                      message:
                        "Team name must contain at least 2 characters.",
                    },
                    {
                      max: 80,
                      message:
                        "Team name cannot exceed 80 characters.",
                    },
                  ]}
                >
                  <Input
                    size="large"
                    prefix={<TeamOutlined />}
                    placeholder="Example: Aramyaw Warriors"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item
                  name="barangay"
                  label="Barangay or community"
                  rules={[
                    {
                      required: true,
                      message:
                        "Please enter your barangay or community.",
                    },
                  ]}
                >
                  <Input
                    size="large"
                    placeholder="Example: Barangay 109-A"
                  />
                </Form.Item>
              </Col>
            </Row>
          </Card>

          <Card className="join-form-card">
            <div className="join-form-heading">
              <span>03</span>

              <div>
                <Title level={3}>Coach information</Title>
                <Text>
                  The coach will be the team&apos;s primary contact.
                </Text>
              </div>
            </div>

            <Row gutter={16}>
              <Col xs={24} md={12}>
                <Form.Item
                  name="coachFirstName"
                  label="First name"
                  rules={[
                    {
                      required: true,
                      message: "Please enter the first name.",
                    },
                  ]}
                >
                  <Input
                    size="large"
                    prefix={<UserOutlined />}
                    placeholder="First name"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item
                  name="coachLastName"
                  label="Last name"
                  rules={[
                    {
                      required: true,
                      message: "Please enter the last name.",
                    },
                  ]}
                >
                  <Input
                    size="large"
                    placeholder="Last name"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item
                  name="coachEmail"
                  label="Email address"
                  rules={[
                    {
                      required: true,
                      message: "Please enter an email address.",
                    },
                    {
                      type: "email",
                      message: "Please enter a valid email address.",
                    },
                  ]}
                >
                  <Input
                    size="large"
                    type="email"
                    placeholder="coach@example.com"
                  />
                </Form.Item>
              </Col>

              <Col xs={24} md={12}>
                <Form.Item
                  name="coachContactNumber"
                  label="Contact number"
                  rules={[
                    {
                      required: true,
                      message: "Please enter a contact number.",
                    },
                    {
                      pattern: /^(09|\+639)\d{9}$/,
                      message:
                        "Enter a valid Philippine mobile number.",
                    },
                  ]}
                >
                  <Input
                    size="large"
                    placeholder="09XXXXXXXXX"
                  />
                </Form.Item>
              </Col>

              <Col span={24}>
                <Form.Item
                  name="assistantCoach"
                  label="Assistant coach"
                >
                  <Input
                    size="large"
                    placeholder="Optional assistant coach name"
                  />
                </Form.Item>
              </Col>
            </Row>
          </Card>

          <Card className="join-form-card">
            <div className="join-form-heading">
              <span>04</span>

              <div>
                <Title level={3}>Final details</Title>
                <Text>
                  Include any information the organizers should know.
                </Text>
              </div>
            </div>

            <Form.Item name="notes" label="Additional notes">
              <TextArea
                rows={4}
                maxLength={500}
                showCount
                placeholder="Optional notes about your team..."
              />
            </Form.Item>

            <Divider />

            <Form.Item
              name="acceptedTerms"
              valuePropName="checked"
              rules={[
                {
                  validator: (_, checked) =>
                    checked
                      ? Promise.resolve()
                      : Promise.reject(
                          new Error(
                            "You must confirm the information before submitting.",
                          ),
                        ),
                },
              ]}
            >
              <Checkbox>
                I confirm that the information provided is correct. I
                understand that submitting this form does not
                automatically confirm the team&apos;s league entry.
              </Checkbox>
            </Form.Item>

            <div className="join-submit-row">
              <div>
                <Text strong>Ready to submit?</Text>

                <Text type="secondary">
                  Aramyaw will review your registration before approval.
                </Text>
              </div>

              <Button
                type="primary"
                htmlType="submit"
                size="large"
                loading={submitting}
                disabled={divisions.length === 0}
                icon={<TrophyOutlined />}
              >
                Submit team registration
              </Button>
            </div>
          </Card>
        </Form>
      </div>
    </main>
  );
}
