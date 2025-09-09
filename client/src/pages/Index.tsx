// Update this page (the content is just a fallback if you fail to update the page)

import RefreshButton from "@/components/common/RefreshButton";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <div className="p-4 flex justify-end">
        <RefreshButton />
      </div>
      <div className="text-center flex items-center justify-center">
        <h1 className="text-4xl font-bold mb-4">Welcome to Your Blank App</h1>
        <p className="text-xl text-muted-foreground">Start building your amazing project here!</p>
      </div>
    </div>
  );
};

export default Index;
