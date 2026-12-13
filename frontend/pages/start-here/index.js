import React, { useState } from 'react'

//framer motion
import { motion } from "framer-motion";

//variants
import { fadeIn } from "@/variants";
import Footer from '@/components/Footer';
import Faq from "@/components/Faq";
import Link from 'next/link';
import Head from 'next/head';

const initialFormState = {
  fullName: "",
  position: "",
  brandName: "",
  brandType: "",
  services: "",
  socialOrWebsite: "",
  email: "",
  phone: "",
  location: "",
  serviceType: "",
  budgetRange: "",
  duration: "",
  details: "",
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
    case "position": {
      const trimmed = value.trim();
      if (!trimmed) return "Your Position is required.";
      if (trimmed.length < 2) return "Position must be at least 2 characters.";
      return "";
    }
    case "brandName": {
      const trimmed = value.trim();
      if (!trimmed) return "Brand Name is required.";
      if (trimmed.length < 2) return "Brand Name must be at least 2 characters.";
      return "";
    }
    case "brandType": {
      if (!value) return "Please select a Brand Type.";
      return "";
    }
    case "services": {
      const trimmed = value.trim();
      if (!trimmed) return "Your Services is required.";
      if (trimmed.length < 3) return "Please describe your services (at least 3 characters).";
      return "";
    }
    case "socialOrWebsite": {
      const trimmed = value.trim();
      if (!trimmed) return "Social Media handle or Website link is required.";
      const isHandle = /^@[a-zA-Z0-9._-]{2,}$/.test(trimmed);
      const isUrlOrDomain = /^(https?:\/\/)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/\S*)?$/.test(trimmed);
      if (!isHandle && !isUrlOrDomain) {
        return "Please enter a valid social handle (e.g. @yourbrand) or website URL (e.g. https://yourbrand.com).";
      }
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
    case "serviceType": {
      if (!value) return "Please select a Project/Service Type.";
      return "";
    }
    case "budgetRange": {
      if (!value) return "Please select a Budget Range.";
      return "";
    }
    case "duration": {
      if (!value) return "Please select a Duration.";
      return "";
    }
    case "details": {
      const trimmed = value.trim();
      if (!trimmed) return "Please tell us more about your project.";
      if (trimmed.length < 10) return "Please provide at least 10 characters of project details.";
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

function StartHere() {
  const [formData, setFormData] = useState(initialFormState);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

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

    const allTouched = {};
    Object.keys(initialFormState).forEach((field) => {
      allTouched[field] = true;
    });
    setTouched(allTouched);

    if (Object.keys(validationErrors).length > 0) {
      setSubmitted(false);
      setSubmitError("");
      return;
    }

    const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
    const endpoint = apiBaseUrl ? `${apiBaseUrl}/api/start-here` : "/api/start-here";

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
          result.error || "Something went wrong while sending your project brief. Please try again."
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
        <title>Get Started - Kobisoft Digitals</title>
        <meta name="description" content="Begin your journey with Kobisoft Digitals today. Get in touch to discuss your digital marketing needs and explore how we can help you achieve your business goals." />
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
                    Get Started
                </div>
            </motion.div>

            {/* Contact Form Here */}
            <div className='w-full z-3 h-max gap-[20px] mt-[-40px] mb-[50px]'>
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
                      Thank you! Your project brief has been sent successfully.
                    </div>
                  )}

                  {submitError && (
                    <div
                      role="alert"
                      className="rounded-[12px] border border-[#F13024]/40 bg-[#F13024]/10 px-[20px] py-[14px] text-[#F13024] text-sm"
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
                    <label htmlFor="position" className='text-white mb-2'>Your Position *</label>
                    <input
                      id="position"
                      name="position"
                      type="text"
                      value={formData.position}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="Owner, CEO, Manager"
                      aria-invalid={Boolean(errors.position)}
                      className={inputClassName("position")}
                    />
                    {errors.position && (
                      <span role="alert" className="text-[#F13024] text-sm mt-1.5">{errors.position}</span>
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
                    <label htmlFor="brandType" className='text-white mb-2'>Brand Type *</label>
                    <select
                      name="brandType"
                      id="brandType"
                      value={formData.brandType}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      aria-invalid={Boolean(errors.brandType)}
                      className={inputClassName("brandType")}
                    >
                      <option value="">Select One</option>
                      <option value="Product-based">Product-based</option>
                      <option value="Service-based">Service-based</option>
                      <option value="E-commerce/Online Store">E-commerce/Online Store</option>
                      <option value="Restaurant/Food & Beverage">Restaurant/Food & Beverage</option>
                      <option value="Event or Hospitality">Event or Hospitality</option>
                      <option value="Fashion or Beauty">Fashion or Beauty</option>
                      <option value="Banking or Finance">Banking or Finance</option>
                      <option value="Tech/Saas">Tech/Saas</option>
                      <option value="Health & Wellness">Health & Wellness</option>
                      <option value="Creative/Media">Creative/Media</option>
                      <option value="Education/Training">Education/Training</option>
                      <option value="Real Estate/Property">Real Estate/Property</option>
                      <option value="NGO/Non-profit">NGO/Non-profit</option>
                      <option value="other">Other</option>
                    </select>
                    {errors.brandType && (
                      <span role="alert" className="text-[#F13024] text-sm mt-1.5">{errors.brandType}</span>
                    )}
                  </div>

                  <div className="flex flex-col">
                    <label htmlFor="services" className='text-white mb-2'>Your Services *</label>
                    <input
                      id="services"
                      name="services"
                      type="text"
                      value={formData.services}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="Products or services you offer"
                      aria-invalid={Boolean(errors.services)}
                      className={inputClassName("services")}
                    />
                    {errors.services && (
                      <span role="alert" className="text-[#F13024] text-sm mt-1.5">{errors.services}</span>
                    )}
                  </div>

                  <div className="flex flex-col">
                    <label htmlFor="socialOrWebsite" className='text-white mb-2'>Social Media or Website *</label>
                    <input
                      id="socialOrWebsite"
                      name="socialOrWebsite"
                      type="text"
                      value={formData.socialOrWebsite}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="Your brand's social media handle or website link"
                      aria-invalid={Boolean(errors.socialOrWebsite)}
                      className={inputClassName("socialOrWebsite")}
                    />
                    {errors.socialOrWebsite && (
                      <span role="alert" className="text-[#F13024] text-sm mt-1.5">{errors.socialOrWebsite}</span>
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
                    <label htmlFor="serviceType" className='text-white mb-2'>Project/Service Type *</label>
                    <select
                      name="serviceType"
                      id="serviceType"
                      value={formData.serviceType}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      aria-invalid={Boolean(errors.serviceType)}
                      className={inputClassName("serviceType")}
                    >
                      <option value="">Select One</option>
                      <option value='Branding & Identity'>Branding & Identity</option>
                      <option value='Creative Design'>Creative Design</option>
                      <option value='Digital Market'>Digital Market</option>
                      <option value='Social Media Management'>Social Media Management</option>
                      <option value='Video & Motion Design'>Video & Motion Design</option>
                      <option value='Website Design & Development'>Website Design & Development</option>
                      <option value='App Design & Development'>App Design & Development</option>
                    </select>
                    {errors.serviceType && (
                      <span role="alert" className="text-[#F13024] text-sm mt-1.5">{errors.serviceType}</span>
                    )}
                  </div>

                  <div className="flex flex-col">
                    <label htmlFor="budgetRange" className='text-white mb-2'>Budget Range *</label>
                    <select
                      name="budgetRange"
                      id="budgetRange"
                      value={formData.budgetRange}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      aria-invalid={Boolean(errors.budgetRange)}
                      className={inputClassName("budgetRange")}
                    >
                      <option value="">Select One</option>
                      <option value='$1,000 - $10,000'>$1,000 - $10,000</option>
                      <option value='$10,000 - $50,000'>$10,000 - $50,000</option>
                      <option value='$50,000 - $100,000'>$50,000 - $100,000</option>
                      <option value='not_sure'>Not sure, let&apos;s talk first</option>
                    </select>
                    {errors.budgetRange && (
                      <span role="alert" className="text-[#F13024] text-sm mt-1.5">{errors.budgetRange}</span>
                    )}
                  </div>

                  <div className="flex flex-col">
                    <label htmlFor="duration" className='text-white mb-2'>Duration *</label>
                    <select
                      name="duration"
                      id="duration"
                      value={formData.duration}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      aria-invalid={Boolean(errors.duration)}
                      className={inputClassName("duration")}
                    >
                      <option value="">Select One</option>
                      <option value="1 week">1 week</option>
                      <option value="2 weeks">2 weeks</option>
                      <option value="4 weeks">4 weeks</option>
                      <option value="3 months+">3 months+</option>
                    </select>
                    {errors.duration && (
                      <span role="alert" className="text-[#F13024] text-sm mt-1.5">{errors.duration}</span>
                    )}
                  </div>

                  <div className="flex flex-col">
                    <label htmlFor="details" className='text-white mb-2'>Tell Us More *</label>
                    <textarea
                      id="details"
                      name="details"
                      value={formData.details}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="Anything else you want us to know about your project..."
                      aria-invalid={Boolean(errors.details)}
                      className={`${inputClassName("details")} h-[150px] resize-none`}
                    ></textarea>
                    {errors.details && (
                      <span role="alert" className="text-[#F13024] text-sm mt-1.5">{errors.details}</span>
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
            </div>

              {/* Faq Banner */}
              <div className="flex flex-col h-max w-full gap-10 items-center justify-center pb-[80px] pt-[80px] mt-[40px]">
                  <Faq/>
              </div>


              {/* Footer */}
              <Footer />


        </div>

      </div>
    </>
  )
}

export default StartHere