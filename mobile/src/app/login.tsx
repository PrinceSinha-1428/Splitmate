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

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useUser();

  const emailRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const passwordRef = useRef<React.ElementRef<typeof TextInput>>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState("");
  const [modalMessage, setModalMessage] = useState("");

  function showModal(title: string, message: string) {
    setModalTitle(title);
    setModalMessage(message);
    setModalVisible(true);
  }

  async function handleLogin() {
    if (loading) return;

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      showModal("Missing details", "Enter your email and password.");

      if (!normalizedEmail) {
        emailRef.current?.focus();
      } else {
        passwordRef.current?.focus();
      }

      return;
    }

    try {
      setLoading(true);
      Keyboard.dismiss();

      await login(normalizedEmail, password);

      router.replace("/");
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        "Unable to log in. Please try again.";

      showModal("Login failed", String(message));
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
          paddingTop: 64,
          paddingBottom: 36,
        }}
        enableOnAndroid
        enableAutomaticScroll
        extraScrollHeight={Platform.OS === "ios" ? 24 : 100}
        keyboardShouldPersistTaps="handled"
        keyboardOpeningTime={250}
        showsVerticalScrollIndicator={false}
      >
        {/* SplitWise branding */}
        <View className="mb-3">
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

        {/* Login form */}
        <View className="flex-1 justify-center pb-8">
          <Text className="text-4xl font-bold text-white">
            Welcome back
          </Text>

          <Text className="mt-2 text-base text-slate-400">
            Sign in to manage your shared expenses.
          </Text>

          <View className="mt-8">
            <Text className="mb-2 text-sm font-medium text-slate-300">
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

            <Text className="mb-2 mt-5 text-sm font-medium text-slate-300">
              Password
            </Text>

            <TextInput
              ref={passwordRef}
              className="rounded-xl border border-slate-700 bg-[#111B2E] px-4 py-4 text-white"
              placeholder="Enter your password"
              placeholderTextColor="#64748B"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={handleLogin}
              editable={!loading}
            />

            <Pressable
              className={`mt-8 items-center rounded-xl bg-[#35D07F] py-4 ${
                loading ? "opacity-70" : ""
              }`}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#0B1220" />
              ) : (
                <Text className="font-bold text-[#0B1220]">
                  Login
                </Text>
              )}
            </Pressable>
          </View>

          <View className="mt-6 flex-row justify-center">
            <Text className="text-slate-400">
              Don't have an account?{" "}
            </Text>

            <Link href="/register" asChild>
              <Pressable>
                <Text className="font-semibold text-[#35D07F]">
                  Register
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