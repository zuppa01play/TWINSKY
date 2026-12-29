import React from "react";
import {Routes, Route } from "react-router-dom";

import HeaderPage from "./HeadFoot/HeaderPage/HeaderPage";
import HomePage from "./Components/HomePage/HomePage";
import AboutPage from "./Components/AboutPage/AboutPage";
import BreakChain from "./Components/BreakChain/BreakChain";

function App() {
  return (

   <div>
       <HeaderPage />

      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
      </Routes>
      <BreakChain/>
   </div>
   
  );
}

export default App;