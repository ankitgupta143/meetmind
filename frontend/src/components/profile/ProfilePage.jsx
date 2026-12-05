"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import {
  validateName,
  validatePhone,
  validateMaxLength,
} from "@/lib/validation";

import ProfileHeader from "./ProfileHeader";
import ProfileAvatar from "./ProfileAvatar";
import PersonalInformation from "./PersonalInformation";
import ProfileActions from "./ProfileActions";
import ProfileStats from "./ProfileStats";
import ProfileActivity from "./ProfileActivity";
import ProfileSecurity from "./ProfileSecurity";

import { Bot, FileText, FolderKanban, Video } from "lucide-react";
import ChangePasswordModal from "@/components/settings/modals/ChangePasswordModal";
import ActiveSessionsModal from "@/components/settings/modals/ActiveSessionsModal";
import TwoFactorModal from "@/components/settings/modals/TwoFactorModal";
import DeleteAccountModal from "@/components/settings/modals/DeleteAccountModal";

const mapUserToProfile = (user) => ({
  firstName: user?.firstName ?? "",
  lastName: user?.lastName ?? "",
  email: user?.email ?? "",
  phone: user?.profile?.phone ?? "",
  company: user?.profile?.company ?? "",
  role: user?.profile?.jobTitle ?? "",
  timezone: user?.settings?.localization?.timezone ?? "",
  country: user?.profile?.country ?? "",
  language: user?.settings?.localization?.language ?? "",
});

const mapProfileToRequest = (values) => ({
  firstName: values.firstName.trim(),
  lastName: values.lastName.trim(),
  phone: values.phone.trim(),
  company: values.company.trim(),
  jobTitle: values.role.trim(),
  timezone: values.timezone.trim(),
  country: values.country.trim(),
  language: values.language.trim(),
});

const ProfileForm = ({ user, updateUser }) => {
  const [values, setValues] = useState(() => mapUserToProfile(user));
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [activeSessionsOpen, setActiveSessionsOpen] = useState(false);
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [overview, setOverview] = useState(null);

  useEffect(() => {
    let ignore = false;
    api
      .get("/users/me/overview")
      .then((res) => {
        if (!ignore && res.data?.success && res.data?.data) {
          setOverview(res.data.data);
        }
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  const statsList = [
    {
      label: "Meetings",
      value: String(overview?.stats?.meetings ?? 0),
      icon: Video,
      color: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "AI Chats",
      value: String(overview?.stats?.aiChats ?? 0),
      icon: Bot,
      color: "bg-violet-50 text-violet-600",
    },
    {
      label: "AI Summaries",
      value: String(overview?.stats?.summaries ?? 0),
      icon: FileText,
      color: "bg-amber-50 text-amber-600",
    },
    {
      label: "Workspace Items",
      value: String(overview?.stats?.workspaceItems ?? 0),
      icon: FolderKanban,
      color: "bg-emerald-50 text-emerald-600",
    },
  ];
  const activityList = overview?.recentActivity || [];

  const handleSecurityAction = (action) => {
    if (action === "Change Password") {
      setChangePasswordOpen(true);
    } else if (action === "Active Sessions") {
      setActiveSessionsOpen(true);
    } else if (action === "Two-factor authentication") {
      setTwoFactorOpen(true);
    } else if (action === "Delete account") {
      setDeleteAccountOpen(true);
    } else {
      toast.info(`${action} is managed in Settings.`);
    }
  };

  const validateProfile = () => {
    const next = {
      firstName: validateName(values.firstName, "First name"),
      lastName: validateName(values.lastName, "Last name"),
      phone: validatePhone(values.phone),
      company: validateMaxLength(values.company, 100, "Company"),
      role: validateMaxLength(values.role, 100, "Job title"),
      timezone: validateMaxLength(values.timezone, 100, "Timezone"),
      country: validateMaxLength(values.country, 100, "Country"),
      language: validateMaxLength(values.language, 20, "Language"),
    };
    setErrors(next);
    return Object.values(next).every((v) => !v);
  };

  const change = (field, value) => {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: null }));
  };

  const handleSave = async () => {
    if (saving) return;
    if (!validateProfile())
      return toast.error("Please fix the form errors before saving.");

    setSaving(true);
    try {
      const payload = mapProfileToRequest(values);
      const response = await api.patch("/users/me", payload);

      const updatedUser = response.data?.data?.user;
      if (!updatedUser) {
        throw new Error("Invalid response from server.");
      }

      // Update global auth state
      updateUser(updatedUser);

      // Update local form state
      setValues(mapUserToProfile(updatedUser));

      toast.success("Profile changes saved successfully.");
    } catch (error) {
      const message =
        error.response?.data?.message || "Failed to update profile.";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (result) => {
    if (!result.success) {
      toast.error(result.error);
      return;
    }

    try {
      const formData = new FormData();
      formData.append("avatar", result.file);
      const response = await api.post("/users/me/avatar", formData);
      const updatedUser = response.data?.data?.user;

      if (!updatedUser) {
        throw new Error("Invalid response from server.");
      }

      updateUser(updatedUser);
      toast.success("Avatar uploaded successfully.");
    } catch (error) {
      const message =
        error.response?.data?.message || "Failed to upload avatar.";
      toast.error(message);
    }
  };

  const handleAvatarRemove = async () => {
    try {
      const response = await api.delete("/users/me/avatar");
      const updatedUser = response.data?.data?.user;

      if (!updatedUser) {
        throw new Error("Invalid response from server.");
      }

      updateUser(updatedUser);
      toast.success("Avatar removed successfully");
    } catch (error) {
      const message = error.response?.data?.message || "Failed to remove avatar.";
      toast.error(message);
    }
  };

  return (
    <div className="motion-stagger mx-auto max-w-6xl space-y-8 pb-10">
      <ProfileHeader />

      <ProfileAvatar
        name={`${values.firstName} ${values.lastName}`}
        avatarUrl={user?.avatar?.url}
        onUpload={handleAvatarUpload}
        onRemove={handleAvatarRemove}
      />

      <PersonalInformation values={values} onChange={change} errors={errors} />

      <ProfileActions onSave={handleSave} saving={saving} />

      <ProfileStats stats={statsList} />

      <div className="grid gap-6 lg:grid-cols-2">
        <ProfileActivity activity={activityList} />

        <ProfileSecurity onAction={handleSecurityAction} />
      </div>

      <ChangePasswordModal
        isOpen={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
        user={user}
      />
      <ActiveSessionsModal
        isOpen={activeSessionsOpen}
        onClose={() => setActiveSessionsOpen(false)}
      />
      <TwoFactorModal
        isOpen={twoFactorOpen}
        onClose={() => setTwoFactorOpen(false)}
        user={user}
        onUpdateUser={updateUser}
      />
      <DeleteAccountModal
        isOpen={deleteAccountOpen}
        onClose={() => setDeleteAccountOpen(false)}
        user={user}
      />
    </div>
  );
};

const ProfilePage = () => {
  const { user, loading, updateUser } = useAuth();

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl py-20 text-center text-zinc-500">
        Loading profile...
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <ProfileForm
      key={user.id || user._id || "user"}
      user={user}
      updateUser={updateUser}
    />
  );
};

export default ProfilePage;
