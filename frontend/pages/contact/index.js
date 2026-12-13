

import { useState } from "react";

//framer motion
import { motion } from "framer-motion";

//variants
import { fadeIn } from "@/variants";
import Footer from '@/components/Footer';
import Faq from "@/components/Faq";
import Link from "next/link";
import Head from "next/head";

const initialFormState = {
  fullName: "",
  brandName: "",
  email: "",
  phone: "",
  location: "",
  message: "",
  agreeToPrivacy: false,
};

const validateField = (name, value) => {
  switch (name) {
    case "fullName": {
      const trimmed = value.trim();
      if (!trimmed) return "Full Name is required.";
      if (trimmed.length < 2) return "Full Name must be at least 2 characters.";
      if (!/^[a-zA-Z\s'.-]+$/.test(trimmed)) return "Please enter a valid Full Name.";
      return "";
    }
    case "brandName": {
      const trimmed = value.trim();
      if (!trimmed) return "Brand Name is required.";
      if (trimmed.length < 2) return "Brand Name must be at least 2 characters.";
      return "";
    }
    case "email": {
      const trimmed = value.trim();
      if (!trimmed) return "Email is required.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
        return "Please enter a valid email address.";
      }
      return "";
    }
    case "phone": {
      const trimmed = value.trim();
      if (!trimmed) return "Phone Number is required.";
      if (!/^[+\d\s().-]+$/.test(trimmed)) {
        return "Phone Number can only contain digits, spaces, +, -, and parentheses.";
      }
      const digitsOnly = trimmed.replace(/\D/g, "");
      if (digitsOnly.length < 7 || digitsOnly.length > 15) {
        return "Please enter a valid Phone Number (7 to 15 digits).";
      }
      return "";
    }
    case "location": {
      const trimmed = value.trim();
      if (!trimmed) return "Location is required.";
      if (trimmed.length < 3) return "Location must be at least 3 characters.";
      return "";
    }
    case "message": {
      const trimmed = value.trim();
      if (!trimmed) return "Message is required.";
      if (trimmed.length < 10) return "Message must be at least 10 characters.";
      return "";
    }
    case "agreeToPrivacy": {
      if (!value) return "You must agree to the Privacy Policy to continue.";
      return "";
    }
    default:
      return "";
  }
};

const validateForm = (values) => {
  const newErrors = {};
  Object.keys(initialFormState).forEach((field) => {
    const error = validateField(field, values[field]);
    if (error) {
      newErrors[field] = error;
    }
  });
  return newErrors;
};

const Contact = () => {
  const [formData, setFormData] = useState(initialFormState);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e) => {
    const { name, type, checked, value } = e.target;
    const fieldValue = type === "checkbox" ? checked : value;

    setFormData((prev) => ({ ...prev, [name]: fieldValue }));
    if (submitted) setSubmitted(false);
    if (submitError) setSubmitError("");

    if (touched[name] || errors[name]) {
      const fieldError = validateField(name, fieldValue);
      setErrors((prev) => ({ ...prev, [name]: fieldError }));
    }
  };

  const handleBlur = (e) => {
    const { name, type, checked, value } = e.target;
    const fieldValue = type === "checkbox" ? checked : value;

    setTouched((prev) => ({ ...prev, [name]: true }));
    const fieldError = validateField(name, fieldValue);
    setErrors((prev) => ({ ...prev, [name]: fieldError }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateForm(formData);
    setErrors(validationErrors);
    setTouched({
      fullName: true,
      brandName: true,
      email: true,
      phone: true,
      location: true,
      message: true,
      agreeToPrivacy: true,
    });

    if (Object.keys(validationErrors).length > 0) {
      setSubmitted(false);
      setSubmitError("");
      return;
    }

    const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
    const endpoint = apiBaseUrl ? `${apiBaseUrl}/api/contact` : "/api/contact";

    setIsSubmitting(true);
    setSubmitError("");
    setSubmitted(false);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (result.errors && typeof result.errors === "object") {
          setErrors(result.errors);
        }
        setSubmitError(
          result.error || "Something went wrong while sending your message. Please try again."
        );
        return;
      }

      setSubmitted(true);
      setFormData(initialFormState);
      setTouched({});
      setErrors({});
    } catch {
      setSubmitError("Unable to connect to the server. Please try again shortly.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClassName = (field) =>
    `bg-[#2D2D30] rounded-[12px] px-[20px] py-[10px] text-white border transition-colors duration-200 focus:outline-none ${
      errors[field]
        ? "border-[#F13024] focus:border-[#F13024]"
        : "border-transparent focus:border-[#ffffff50]"
    }`;

  return (
    <>
      <Head>
        <title>Contact Us - Kobisoft Digitals</title>
        <meta name="description" content="Learn more about Kobisoft Digitals, a leading digital solutions agency dedicated to creating impactful online experiences through creativity, strategy, and technology." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/siteicon.ico" />
      </Head>
      <div className="flex flex-col h-max relative items-center justify-center top-0">


        {/* Blur Effect */}
        <div className="flex items-center w-screen h-screen justify-center absolute top-0">
          <div className="bg-[#B11A3D] h-[350px] w-[750px] rounded-[50%] z-1 blur-2xl ml-[500px]"></div>
          <div className="bg-[#ffffff] opacity-4 w-screen h-full absolute z-2"></div>
        </div>

        {/* hero section */}

        <div className="flex flex-col items-center bg-[#00000060] 
                xl:bg-[#00000060] gap-[20px] w-full  z-3 relative">

            <motion.div 
                variants={fadeIn('down', 0.2)}
                initial="hidden"
                className="flex flex-col gap-[20px] w-[80%] h-max z-3
                pl-[0px] pt-[100px] xl:pt-[150px] lg:pt-[150px] pr-[0px] pb-[50px] 
                xl:pl-[0px] xl:pr-[0px] xl:pb-[50px] "
                animate="show"
                exit="hidden">

                {/* pane */}
                <div className="bg-[#B11A3D] w-[50px] h-[5px] xl:w-[100px] xl:h-[6px]"></div>
                {/* text */}
                <div className="font-thin
                    xl:text-[45px] xl:w-[50%] xl:font-light
                    lg:text-[40px] lg:w-[50%] 
                    md:text-[40px] md:w-[70%]
                    text-[23px] w-[90%] 
                    ">
                    {/* title */}
                    Contact Us
                </div>
            </motion.div>

            {/* Contact Form Here */}
            <motion.div 
                variants={fadeIn('up', 0.4)}
                initial="hidden"
                animate="show"
                exit="hidden"
                className='w-full z-3 h-max gap-[20px] mt-[-40px] mb-[50px]'>
                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className='flex flex-col gap-5 border-2 border-[#2D2D30] bg-[#1E1E1E] rounded-[2em] px-[25px] md:px-[50px] py-[40px] md:py-[50px] w-[80%] mx-auto'
                >
                  {submitted && (
                    <div
                      role="status"
                      className="rounded-[12px] border border-emerald-500/40 bg-emerald-500/10 px-[20px] py-[14px] text-emerald-300 text-sm"
                    >
                      Thank you for reaching out! Your message has been sent successfully.
                    </div>
                  )}

                  {submitError && (
                    <div
                      role="alert"
                      className="rounded-[12px] border border-[#F13024]/50 bg-[#F13024]/10 px-[20px] py-[14px] text-red-300 text-sm"
                    >
                      {submitError}
                    </div>
                  )}

                  <div className="flex flex-col">
                    <label htmlFor="fullName" className='text-white mb-2'>Full Name *</label>
                    <input
                      id="fullName"
                      name="fullName"
                      type="text"
                      value={formData.fullName}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="John Doe"
                      aria-invalid={Boolean(errors.fullName)}
                      className={inputClassName("fullName")}
                    />
                    {errors.fullName && (
                      <span role="alert" className="text-[#F13024] text-sm mt-1.5">{errors.fullName}</span>
                    )}
                  </div>

                  <div className="flex flex-col">
                    <label htmlFor="brandName" className='text-white mb-2'>Brand Name *</label>
                    <input
                      id="brandName"
                      name="brandName"
                      type="text"
                      value={formData.brandName}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="Kobisoft Digitals"
                      aria-invalid={Boolean(errors.brandName)}
                      className={inputClassName("brandName")}
                    />
                    {errors.brandName && (
                      <span role="alert" className="text-[#F13024] text-sm mt-1.5">{errors.brandName}</span>
                    )}
                  </div>

                  <div className="flex flex-col">
                    <label htmlFor="email" className='text-white mb-2'>Email *</label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="ayochuks@kobisoftdigitals.com"
                      aria-invalid={Boolean(errors.email)}
                      className={inputClassName("email")}
                    />
                    {errors.email && (
                      <span role="alert" className="text-[#F13024] text-sm mt-1.5">{errors.email}</span>
                    )}
                  </div>

                  <div className="flex flex-col">
                    <label htmlFor="phone" className='text-white mb-2'>Phone Number *</label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="+234 xxx xxx xxx"
                      aria-invalid={Boolean(errors.phone)}
                      className={inputClassName("phone")}
                    />
                    {errors.phone && (
                      <span role="alert" className="text-[#F13024] text-sm mt-1.5">{errors.phone}</span>
                    )}
                  </div>

                  <div className="flex flex-col">
                    <label htmlFor="location" className='text-white mb-2'>Location *</label>
                    <input
                      id="location"
                      name="location"
                      type="text"
                      value={formData.location}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="Country & Your business address"
                      aria-invalid={Boolean(errors.location)}
                      className={inputClassName("location")}
                    />
                    {errors.location && (
                      <span role="alert" className="text-[#F13024] text-sm mt-1.5">{errors.location}</span>
                    )}
                  </div>

                  <div className="flex flex-col">
                    <label htmlFor="message" className='text-white mb-2'>Message *</label>
                    <textarea
                      id="message"
                      name="message"
                      value={formData.message}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="Type your message..."
                      aria-invalid={Boolean(errors.message)}
                      className={`${inputClassName("message")} h-[150px] resize-none`}
                    ></textarea>
                    {errors.message && (
                      <span role="alert" className="text-[#F13024] text-sm mt-1.5">{errors.message}</span>
                    )}
                  </div>

                  <div className="flex flex-col">
                    <div className="flex flex-row items-center gap-2">
                      <input
                        id="agreeToPrivacy"
                        name="agreeToPrivacy"
                        type="checkbox"
                        checked={formData.agreeToPrivacy}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        aria-invalid={Boolean(errors.agreeToPrivacy)}
                        className='w-[20px] h-[20px] accent-[#B11A3D] cursor-pointer'
                      />
                      <label htmlFor="agreeToPrivacy" className="cursor-pointer">
                        I agree to the <Link href={'/privacy'} className='cursor-pointer text-[#B11A3D] hover:underline hover:text-[#B11A3D]'>Privacy Policy.</Link>
                      </label>
                    </div>
                    {errors.agreeToPrivacy && (
                      <span role="alert" className="text-[#F13024] text-sm mt-1.5">{errors.agreeToPrivacy}</span>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className='bg-[#B11A3D] text-white font-semibold rounded-[3em] px-[20px] py-[10px] hover:bg-[#9e1530] transition-colors duration-300 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed'
                  >
                    {isSubmitting ? "Sending..." : "Send Message"}
                  </button>

                </form>
            </motion.div>


        </div>

        {/* Faq Banner */}
        <div className="flex flex-col h-max w-full gap-10 items-center justify-center pb-[80px] pt-[80px] mt-[40px]">
          <Faq/>
        </div>


        {/* Footer */}
        <Footer />
      </div>
    </>
  );
};

export default Contact;
