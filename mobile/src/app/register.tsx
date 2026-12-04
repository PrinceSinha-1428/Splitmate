import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { Link, useRouter } from "expo-router";
import { useUser } from "@/context/UserContext";

export default function RegisterScreen() {
  const router = useRouter();
  const { register } = useUser();

  const nameRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const emailRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const passwordRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const confirmPasswordRef = useRef<React.ElementRef<typeof TextInput>>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState("");
  const [modalMessage, setModalMessage] = useState("");

  function showModal(title: string, message: string) {
    setModalTitle(title);
    setModalMessage(message);
    setModalVisible(true);
  }

  async function handleRegister() {
    if (loading) return;

    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (!trimmedName) {
      showModal("Missing details", "Please enter your name.");
      nameRef.current?.focus();
      return;
    }

    if (!normalizedEmail) {
      showModal("Missing details", "Please enter your email.");
      emailRef.current?.focus();
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      showModal("Invalid email", "Please enter a valid email address.");
      emailRef.current?.focus();
      return;
    }

    if (password.length < 8) {
      showModal(
        "Weak password",
        "Your password must be at least 8 characters long."
      );
      passwordRef.current?.focus();
      return;
    }

    if (password !== confirmPassword) {
      showModal("Password mismatch", "The passwords do not match.");
      confirmPasswordRef.current?.focus();
      return;
    }

    try {
      setLoading(true);
      Keyboard.dismiss();

      await register(trimmedName, normalizedEmail, password);

      router.replace("/");
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        "Unable to create your account. Please try again.";

      showModal("Registration failed", String(message));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <KeyboardAwareScrollView
        className="flex-1 bg-[#0B1220]"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 24,
          paddingTop: 80,
          paddingBottom: 36,
        }}
        enableOnAndroid
        enableAutomaticScroll
        extraScrollHeight={Platform.OS === "ios" ? 24 : 100}
        keyboardShouldPersistTaps="handled"
        keyboardOpeningTime={250}
        showsVerticalScrollIndicator={false}
      >
        {/* Branding */}
        <View className="mb-5">
          <Text className="text-3xl font-extrabold tracking-wide text-white">
            SplitWise
          </Text>

          <Text className="mt-1 text-sm text-slate-400">
            Expenses made simple
          </Text>

          <View className="mt-4 h-1 w-full rounded-full bg-[#35D07F]" />

          <Text className="mt-5 mb-1 text-sm font-medium text-white">
            Good friends. Shared moments. Simple expenses.
          </Text>
        </View>

        {/* Registration form */}
        <View className="pb-8">
          <Text className="text-4xl font-bold text-white">
            Create account
          </Text>

          <Text className="mt-2 text-base text-slate-400">
            Start sharing expenses with your friends.
          </Text>

          <View className="mt-8">
            <Text className="mb-2 text-sm font-medium text-slate-300">
              Name
            </Text>

            <TextInput
              ref={nameRef}
              className="rounded-xl border border-slate-700 bg-[#111B2E] px-4 py-4 text-white"
              placeholder="Your name"
              placeholderTextColor="#64748B"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => emailRef.current?.focus()}
              editable={!loading}
            />

            <Text className="mb-2 mt-4 text-sm font-medium text-slate-300">
              Email
            </Text>

            <TextInput
              ref={emailRef}
              className="rounded-xl border border-slate-700 bg-[#111B2E] px-4 py-4 text-white"
              placeholder="you@example.com"
              placeholderTextColor="#64748B"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => passwordRef.current?.focus()}
              editable={!loading}
            />

            <Text className="mb-2 mt-4 text-sm font-medium text-slate-300">
              Password
            </Text>

            <TextInput
              ref={passwordRef}
              className="rounded-xl border border-slate-700 bg-[#111B2E] px-4 py-4 text-white"
              placeholder="At least 8 characters"
              placeholderTextColor="#64748B"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => confirmPasswordRef.current?.focus()}
              editable={!loading}
            />

            <Text className="mb-2 mt-4 text-sm font-medium text-slate-300">
              Confirm password
            </Text>

            <TextInput
              ref={confirmPasswordRef}
              className="rounded-xl border border-slate-700 bg-[#111B2E] px-4 py-4 text-white"
              placeholder="Re-enter password"
              placeholderTextColor="#64748B"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={handleRegister}
              editable={!loading}
            />

            <Pressable
              className={`mt-7 items-center rounded-xl bg-[#35D07F] py-4 ${
                loading ? "opacity-70" : ""
              }`}
              onPress={handleRegister}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#0B1220" />
              ) : (
                <Text className="font-bold text-[#0B1220]">
                  Create account
                </Text>
              )}
            </Pressable>
          </View>

          <View className="mt-6 flex-row justify-center">
            <Text className="text-slate-400">
              Already have an account?{" "}
            </Text>

            <Link href="/login" asChild>
              <Pressable>
                <Text className="font-semibold text-[#35D07F]">
                  Login
                </Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </KeyboardAwareScrollView>

      {/* Custom message modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/60 px-6">
          <View className="w-full rounded-2xl border border-slate-700 bg-[#111B2E] p-5">
            <Text className="text-lg font-bold text-white">
              {modalTitle}
            </Text>

            <Text className="mt-3 text-base leading-6 text-slate-300">
              {modalMessage}
            </Text>

            <Pressable
              className="mt-5 items-center rounded-xl bg-[#35D07F] py-3"
              onPress={() => setModalVisible(false)}
            >
              <Text className="font-bold text-[#0B1220]">
                OK
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}