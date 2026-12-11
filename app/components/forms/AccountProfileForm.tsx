"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Alert, Button, Card, Input } from "antd";
import BirthDatePicker from "@/app/components/forms/BirthDatePicker";
import {
  requestAccountProfile,
  type AccountProfile,
} from "@/services/account-profile.service";

const manilaDateFormat = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Manila",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function getAgeToday(birthDate: string): number {
  const today = manilaDateFormat.format(new Date());
  const yearDifference = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4));
  const birthdayHasPassed = today.slice(5) >= birthDate.slice(5);

  return birthdayHasPassed ? yearDifference : yearDifference - 1;
}

type ProfileEdits = Pick<AccountProfile, "firstName" | "lastName" | "contactNumber"> & {
  birthDate: string;
};

export default function AccountProfileForm({
  token,
  account,
}: {
  token: string;
  account: "player" | "manager";
}) {
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [edits, setEdits] = useState<Partial<ProfileEdits>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const today = manilaDateFormat.format(new Date());
  const firstName = edits.firstName ?? profile?.firstName ?? "";
  const lastName = edits.lastName ?? profile?.lastName ?? "";
  const birthDate = edits.birthDate ?? profile?.birthDate ?? "";
  const contactNumber = edits.contactNumber ?? profile?.contactNumber ?? "";
  const updates: Partial<ProfileEdits> = {};

  if (profile && !profile.identityLocked) {
    if (firstName.trim() !== profile.firstName) updates.firstName = firstName.trim();
    if (lastName.trim() !== profile.lastName) updates.lastName = lastName.trim();
    if (birthDate !== (profile.birthDate ?? "")) updates.birthDate = birthDate;
  }
  if (profile && contactNumber.trim() !== profile.contactNumber) {
    updates.contactNumber = contactNumber.trim();
  }
  const hasChanges = Object.keys(updates).length > 0;
  const playingStatus = profile?.playingStatus;

  useEffect(() => {
    const controller = new AbortController();

    requestAccountProfile(token, account, { signal: controller.signal })
      .then(setProfile)
      .catch(() => {
        if (!controller.signal.aborted) {
          setError("Could not load your profile. Refresh the page to try again.");
        }
      });

    return () => controller.abort();
  }, [token, account]);

  function editField(field: keyof ProfileEdits, value: string) {
    setEdits((previous) => ({ ...previous, [field]: value }));
    setSaved(false);
    setError("");
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || !hasChanges || saving) return;
    setSaving(true);
    setSaved(false);
    setError("");

    try {
      const updatedProfile = await requestAccountProfile(token, account, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });

      setProfile(updatedProfile);
      setEdits({});
      setSaved(true);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not save your profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card
      title={account === "player" ? "Player profile" : "Profile details"}
      style={{ borderTop: "3px solid #ea580c" }}
    >
      {error && <Alert type="error" title={error} showIcon />}
      {!profile && !error && <p role="status">Loading your profile…</p>}
      {(playingStatus === "banned" || playingStatus === "suspended") && (
        <Alert
          className="mb-4"
          type={playingStatus === "banned" ? "error" : "warning"}
          title={playingStatus === "banned" ? "Playing status: Banned" : "Playing status: Suspended"}
          description={
            <div className="min-w-0 wrap-anywhere">
              <p className="whitespace-pre-wrap">Reason: {profile?.statusReason || "No reason provided."}</p>
              {playingStatus === "suspended" && profile?.suspensionUntil && (
                <p>Suspension end: {profile.suspensionUntil}</p>
              )}
            </div>
          }
          showIcon
        />
      )}
      
      {profile && (
        <form onSubmit={saveProfile} className="flex flex-col gap-4">
          {profile.identityLocked && (
            <Alert
              type="info"
              showIcon
              title="This player is verified. Only admins can edit the first name, last name, and birthdate."
            />
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="player-first-name">First name</label>
              <Input
                id="player-first-name"
                value={firstName}
                autoComplete="given-name"
                disabled={saving || profile.identityLocked}
                required
                onChange={(event) => editField("firstName", event.target.value)}
              />
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="player-last-name">Last name</label>
              <Input
                id="player-last-name"
                value={lastName}
                autoComplete="family-name"
                disabled={saving || profile.identityLocked}
                required
                onChange={(event) => editField("lastName", event.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="player-contact-number">Contact number</label>
            <Input
              id="player-contact-number"
              type="tel"
              value={contactNumber}
              autoComplete="tel"
              disabled={saving}
              placeholder="09XXXXXXXXX"
              onChange={(event) => editField("contactNumber", event.target.value)}
            />
          </div>
          <div>
            <BirthDatePicker
              value={birthDate}
              maxDate={today}
              disabled={saving || profile.identityLocked}
              onChange={(value) => editField("birthDate", value)}
            />
            {profile.birthDate && (
              <p className="mt-1 text-sm">
                Age today: {getAgeToday(profile.birthDate)}
              </p>
            )}
          </div>

          <Button
            type="primary"
            htmlType="submit"
            loading={saving}
            disabled={!hasChanges}
            className="self-start"
          >
            Save profile
          </Button>

          {saved && <Alert type="success" title="Profile saved." showIcon />}
        </form>
      )}
    </Card>
  );
}
