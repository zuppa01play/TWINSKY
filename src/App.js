import React from "react";
import {Routes, Route } from "react-router-dom";

import HeaderPage from "./HeadFoot/HeaderPage/HeaderPage";
import HomePage from "./Components/HomePage/HomePage";

import BreakChain from "./Components/BreakChain/BreakChain";
import GrowEarnings from "./Components/GrowEarnings/GrowEarnings";
import DebugDev from "./Components/DebugDev/DebugDev";
import Register from "./Components/RegisterPage/Register";

function App() {
  return (

   <div>
       <HeaderPage />

      <Routes>
        <Route path="/" element={<HomePage />} />
        {/* <Route path="/about" element={<AboutPage />} /> */}
      </Routes>
      <BreakChain/>
      <GrowEarnings/>
      <DebugDev/>
      <Register/>
   </div>
   
  );
}

export default App;