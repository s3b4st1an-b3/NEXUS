import { Stack } from "expo-router";
export default function Layout(){return <Stack screenOptions={{headerStyle:{backgroundColor:"#181322"},headerTintColor:"#e5cfff",contentStyle:{backgroundColor:"#100d18"}}}><Stack.Screen name="index" options={{title:"NEXUS Arcade"}}/><Stack.Screen name="guide" options={{title:"Guía de supervivencia"}}/></Stack>}
