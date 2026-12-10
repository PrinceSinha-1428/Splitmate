import { RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Header from "@/components/header";
import QuickActions from "@/components/quick-actions";

const Index = () => {
  return (
    <View className="flex-1 bg-app">
      <SafeAreaView
        edges={["top", "left", "right"]}
        className="flex-1 bg-app"
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1 }}
        >
          <Header />
          <QuickActions/>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

export default Index;