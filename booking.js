 // Vérifier que tous les éléments nécessaires sont présents
 const requiredElements = {
   datepicker: document.querySelector("#datepicker"),
   dateValue: document.querySelector("#datevalue"),
   hourPicker: document.querySelector("#heure"),
   minutePicker: document.querySelector("#minute"),
   checkBox: document.querySelector("#checkbox"),
   estimate: document.querySelector("#estimate"),
   errorMessage: document.querySelector("#error")
 };

 // Vérifier que tous les éléments sont présents
 const areAllElementsPresent = Object.values(requiredElements).every(element => element !== null);

 // N'exécuter le script que si tous les éléments sont présents
 if (areAllElementsPresent) {
   let simulatedTime = null;

   const setSimulatedTime = (hour, minute) => {
     const simulatedDate = new Date();
     simulatedDate.setHours(hour);
     simulatedDate.setMinutes(minute);
     simulatedTime = simulatedDate;
     initializeSchedule();
   };

   const getCurrentTime = () => {
     return simulatedTime || new Date();
   };

   const SCHEDULES = {
     mondayToFriday: {
       hours: ["07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17",
         "18", "19", "20"
       ],
       workHours: { start: 7, end: 20 }
     },
     saturday: {
       hours: ["08", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19",
         "20"
       ],
       workHours: { start: 8, end: 20 }
     },
     sunday: {
       hours: ["09", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20"],
       workHours: { start: 9, end: 20 }
     },
     night: { workHours: { start: 21, end: 5 } }
   };

   const HOLIDAYS = [
     "01-01-2024", "01-04-2024", "01-05-2024", "08-05-2024", "09-05-2024",
     "20-05-2024", "14-07-2024", "15-08-2024", "01-11-2024", "11-11-2024",
     "25-12-2024", "01-01-2025", "21-04-2025", "01-05-2025", "08-05-2025",
     "29-05-2025", "09-06-2025", "14-07-2025", "15-08-2025", "01-11-2025",
     "11-11-2025", "25-12-2025"
   ];

   const today = getCurrentTime();
   const tomorrow = new Date(today);
   tomorrow.setDate(tomorrow.getDate() + 1);

   const formatTime = (date) => date.toTimeString().split(" ")[0].slice(0, 5);
   const formatDate = (date) => {
     if (!(date instanceof Date)) {
       date = new Date(date);
     }
     const day = String(date.getDate()).padStart(2, '0');
     const month = String(date.getMonth() + 1).padStart(2, '0');
     const year = date.getFullYear();
     return `${day}-${month}-${year}`;
   };

   const getMinDate = () => (getCurrentTime().getHours() >= 19 ? 1 : 0);

   const isHoliday = (date) => HOLIDAYS.includes(formatDate(date));
   const isWeekend = (date) => [0, 6].includes(date.getDay());
   const isNightHour = (hour) => (hour >= 21 || hour < 6);

   const getCurrentSchedule = (date) => {
     const dayOfWeek = date.getDay();
     if (isHoliday(date)) return SCHEDULES.sunday;
     if (dayOfWeek >= 1 && dayOfWeek <= 5) return SCHEDULES.mondayToFriday;
     if (dayOfWeek === 6) return SCHEDULES.saturday;
     return SCHEDULES.sunday;
   };

   const calculateWorkingHours = (start, end) => {
     let workingHours = 0;
     const currentSchedule = getCurrentSchedule(start);

     while (start < end) {
       const hour = start.getHours();
       const isNight = isNightHour(hour);

       if (isNight) {
         start.setHours(start.getHours() + 1);
         continue;
       }

       if (hour >= currentSchedule.workHours.start && hour < currentSchedule.workHours.end) {
         workingHours++;
       }
       start.setHours(start.getHours() + 1);
     }
     return workingHours;
   };

   const validateBookingTime = (selectedDate, selectedTime) => {
     const currentTime = getCurrentTime();
     const bookingDate = new Date(
       `${selectedDate.split('-').reverse().join('-')}T${selectedTime}:00`
     );
     const hour = parseInt(selectedTime.split(':')[0], 10);
     const isNight = isNightHour(hour);
     const requiredMinutes = isNight ? 120 : 60;

     //console.log(`Validating booking time from ${currentTime} to ${bookingDate}`);
     let minutesBeforeBooking = calculateRemainingWorkingMinutes(currentTime, bookingDate);

     if (minutesBeforeBooking < requiredMinutes) {
       const nextAvailableTime = new Date(currentTime);
       nextAvailableTime.setMinutes(
         currentTime.getMinutes() + (requiredMinutes - minutesBeforeBooking)
       );

       // Ensure the next available time respects the opening hours of tomorrow
       while (!getCurrentSchedule(nextAvailableTime).hours.includes(nextAvailableTime.getHours()
           .toString().padStart(2, '0'))) {
         nextAvailableTime.setMinutes(nextAvailableTime.getMinutes() + 1);
       }

       const formattedNextAvailableTime =
         `${String(nextAvailableTime.getHours()).padStart(2, '0')}:${String(nextAvailableTime.getMinutes()).padStart(2, '0')}`;

       //console.log(`Validation failed. Next available time: ${formattedNextAvailableTime}`);
       return { valid: false, nextAvailableTime: formattedNextAvailableTime, isNight };
     }

     //console.log("Validation passed.");
     return { valid: true };
   };

   const updateNightMessageDisplay = () => {
     const selectedHour = parseInt(hourPicker.value, 10);
     const isNight = isNightHour(selectedHour);

     // Réactiver le bouton dès qu'un changement est détecté
     $("#estimate").removeClass("not-clickable");

     if (isNight) {
       $(".nightmessage").css("display", "flex");
     } else {
       $(".nightmessage").css("display", "none");
     }

     const selectedMinute = minutePicker.value;
     const selectedDate = instance.datepicker("getDate");
     const selectedTime = `${String(selectedHour).padStart(2, '0')}:${selectedMinute}`;

     const validation = validateBookingTime(formatDate(selectedDate), selectedTime);

   };

   const updateTimeValues = (hour, min) => {
     currentHour = hourPicker.value = hour;
     currentMinute = minutePicker.value = min;
   };

   const updateUrl = () => {
     let currentDateFormatted;

     if (getItemFromStorage("date_user") && currentDate)
       currentDateFormatted = currentDate.split("-").reverse().join("-");
     else currentDateFormatted = formatDate(today).split("-").reverse().join("-");

     const axeptioCookie = getCookie("axeptio_cookies");
     if (axeptioCookie) {
       const decodedCookieValue = decodeURIComponent(axeptioCookie);
       const cookieObject = JSON.parse(decodedCookieValue);
       const tokenValue = cookieObject["$$token"];
       sessionStorage.setItem("axeptioToken", tokenValue);
     }

     currentHour = hourPicker.value;
     currentMinute = minutePicker.value;

     okDate = currentDateFormatted + " " + currentHour + ":" + currentMinute;
     setItemsToStorage({
       heure: okDate,
       heure_user: currentHour,
       minute_user: currentMinute,
       date_user: currentDate
     });

     let [
       start_adr,
       start_lat,
       start_lng,
       end_adr,
       end_lat,
       end_lng,
       step0_adr,
       steps0_lat,
       steps0_lng,
       asap,
       tokenValue,
       utmSource,
       utmMedium,
       utmTerm,
       utmContent,
       utmCampaign
     ] = getItemsFromStorage([
       "placedpt",
       "dptLat",
       "dptLng",
       "placeend",
       "endLat",
       "endLng",
       "placestep0",
       "step0Lat",
       "step0Lng",
       "asap",
       "axeptioToken",
       "utm_source",
       "utm_medium",
       "utm_term",
       "utm_content",
       "utm_campaign"
     ]);

     if (asap === undefined) asap = 0;
     let date_order = okDate,
       bookingUrl = "https://www.supervan.fr/reserver?";

     if (start_adr) bookingUrl += `start_adr=${encodeURIComponent(start_adr)}&`;
     if (start_lat) bookingUrl += `start_lat=${start_lat}&`;
     if (start_lng) bookingUrl += `start_lng=${start_lng}&`;
     if (end_adr) bookingUrl += `end_adr=${encodeURIComponent(end_adr)}&`;
     if (end_lat) bookingUrl += `end_lat=${end_lat}&`;
     if (end_lng) bookingUrl += `end_lng=${end_lng}&`;
     if (step0_adr) bookingUrl += `steps[0][adr]=${step0_adr}&`;
     if (steps0_lat) bookingUrl += `steps[0][lat]=${steps0_lat}&`;
     if (steps0_lng) bookingUrl += `steps[0][lng]=${steps0_lng}&`;
     if (asap !== null) bookingUrl += `asap=${asap}&`;
     bookingUrl += `date_order=${date_order}&`;
     bookingUrl += `redirectTo=https://web.supervan.fr&`;
     if (utmSource) bookingUrl += `utm_source=${utmSource}&`;
     if (utmMedium) bookingUrl += `utm_medium=${utmMedium}&`;
     if (utmTerm) bookingUrl += `utm_term=${utmTerm}&`;
     if (utmContent) bookingUrl += `utm_content=${utmContent}&`;
     if (utmCampaign) bookingUrl += `utm_campaign=${utmCampaign}&`;
     bookingUrl += `axeptio_token=${tokenValue}`;

     let encoded = encodeURI(bookingUrl);
     redirectURL = encoded;
   };
   const getAppElement = (query) => document.querySelector(query);

   const getNumberOfMonths = () => {
     const vw = Math.max(
       document.documentElement.clientWidth || 0,
       window.innerWidth || 0
     );
     return vw < 1081 ? 1 : 2;
   };
   const getItemFromStorage = (itemName) => sessionStorage.getItem(itemName);

   const getItemsFromStorage = (itemsName) =>
     itemsName.map((item) => getItemFromStorage(item));

   const setItemsToStorage = (items) =>
     Object.keys(items).forEach((name) => sessionStorage.setItem(name, items[name]));

   const setItemToStorage = (item, value) => sessionStorage.setItem(item, value);

   const removeItemsFromStorage = (itemsName) =>
     itemsName.forEach((item) => sessionStorage.removeItem(item));

   const getCookie = (name) => {
     const value = "; " + document.cookie;
     const parts = value.split("; " + name + "=");
     if (parts.length === 2) {
       return parts.pop().split(";").shift();
     }
   };

   const initializeSchedule = () => {
     const dateNow = getCurrentTime();
     const checkDate = getItemFromStorage("date_user");

     if (!checkDate) {
       if (dateNow.getHours() >= 19) {
         currentDate = formatDate(tomorrow);
         instance.datepicker("setDate", formatDate(tomorrow));
         updateTimeValues("07", "00");
       } else {
         currentDate = formatDate(today);
         instance.datepicker("setDate", formatDate(today));
         updateTimeValuesFromNextAvailable();
       }
     } else {
       currentDate = checkDate;
       instance.datepicker("setDate", checkDate);
       updateTimeValuesFromNextAvailable();
     }

     dateValue.innerText = currentDate === formatDate(today) ? "Aujourd'hui" : currentDate;

     updateHourOptions();
     updateUrl();
     updateNightMessageDisplay();
     $('#heure').trigger('change');
     filterPastHours();
     $("#estimate").removeClass("not-clickable");
   };

   const updateTimeValuesFromNextAvailable = () => {
     const dateNow = getCurrentTime();
     let nextHour = new Date(dateNow.getTime() + 60 * 60 * 1000);
     nextHour.setMinutes(Math.ceil(nextHour.getMinutes() / 5) * 5);

     if (dateNow.getHours() >= 19 || nextHour.getHours() < 7 || nextHour.getHours() >= 20) {
       nextHour.setHours(7, 0);
     }

     updateTimeValues(formatTime(nextHour).slice(0, 2), formatTime(nextHour).slice(3, 5));
   };

   const changeDate = (value) => {
     const todayFormatted = formatDate(today);
     const tomorrowFormatted = formatDate(tomorrow);

     if (value === currentDate) return;
     currentDate = value;

     if (value === todayFormatted) {
       dateValue.innerText = "Aujourd'hui";
     } else if (value === tomorrowFormatted) {
       dateValue.innerText = "Demain";
     } else {
       dateValue.innerText = value;
     }

     checkBox.checked = false;
     setItemToStorage("asap", 0);
        document.querySelector(".checkbox-bastien").classList.remove("is--selected", "w--redirected-checked");

     const selectedDate = new Date(value.split("-").reverse().join("-"));
     if (!(selectedDate instanceof Date) || isNaN(selectedDate)) {
       //console.error("Invalid date selected");
       return;
     }
     const dayOfWeek = selectedDate.getDay(); // Day of the week (0-6)

     updateHourOptions();
     updateNightMessageDisplay();

     if (currentDate !== todayFormatted) {
       if (HOLIDAYS.includes(currentDate)) {
         updateTimeValues("09", "00");
       } else if (dayOfWeek >= 1 && dayOfWeek <= 5) {
         updateTimeValues(SCHEDULES.mondayToFriday.hours[0], "00");
       } else if (dayOfWeek === 6) {
         updateTimeValues(SCHEDULES.saturday.hours[0], "00");
       } else if (dayOfWeek === 0) {
         updateTimeValues(SCHEDULES.sunday.hours[0], "00");
       }
     } else {
       updateTimeValuesFromNextAvailable();
     }

     updateUrl();
     filterPastHours();

     // Appeler basicValidation pour vérifier les validations
     basicValidation();
   };

   const filterPastHours = () => {
     const selectedDate = formatDate(instance.datepicker("getDate"));
     const todayFormatted = formatDate(today);
     const currentTime = getCurrentTime();
     const currentHour = currentTime.getHours();
     const currentMinute = currentTime.getMinutes();
     const hourOptions = Array.from(hourPicker.options);
     const minuteOptions = Array.from(minutePicker.options);

     if (selectedDate === todayFormatted) {
       hourOptions.forEach(option => {
         const hour = parseInt(option.value, 10);
         if (hour < currentHour || (hour === currentHour && currentMinute > 0)) {
           option.style.display = 'none';
         } else if (currentHour >= 18 && hour >= 21) {
           option.style.display = 'none';
         } else {
           option.style.display = 'block';
         }
       });

       minuteOptions.forEach(option => {
         const minute = parseInt(option.value, 10);
         if (parseInt(hourPicker.value) === currentHour && minute <= currentMinute) {
           option.style.display = 'none';
         } else {
           option.style.display = 'block';
         }
       });
     } else {
       hourOptions.forEach(option => {
         const hour = parseInt(option.value, 10);
         if (hour >= 0 && hour < 7 && currentHour >= 18 && selectedDate === formatDate(
             tomorrow)) {
           option.style.display = 'none';
         } else {
           option.style.display = 'block';
         }
       });

       minuteOptions.forEach(option => {
         option.style.display = 'block';
       });
     }
   };

   const calculateRemainingWorkingMinutes = (start, end) => {
     let workingMinutes = 0;
     const endOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23,
       59,
       59);

     //console.log("Starting calculation of remaining working minutes.");
     //console.log(`Start: ${start}`);
     //console.log(`End: ${end}`);

     while (start < end) {
       const currentSchedule = getCurrentSchedule(start);
       const hour = start.getHours();
       const isNight = isNightHour(hour);

       if (isNight) {
         start.setMinutes(start.getMinutes() + 1);
         continue;
       }

       if (hour >= currentSchedule.workHours.start && hour < currentSchedule.workHours.end) {
         workingMinutes++;
       }

       start.setMinutes(start.getMinutes() + 1);

       // If we reach the end of the current day, move to the start of the next day
       if (start > endOfDay(start)) {
         start.setHours(0, 0, 0, 0);
         start.setDate(start.getDate() + 1);
       }
     }

     //console.log(`Total working minutes calculated: ${workingMinutes}`);
     return workingMinutes;
   };

   const updateHourOptions = () => {
     const selectedDate = instance.datepicker("getDate");
     if (!(selectedDate instanceof Date)) {
       //console.error("Invalid date selected");
       return;
     }
     const todayFormatted = formatDate(today);
     let hoursArray = [];

     const selectedDay = selectedDate.getDay();
     const currentHour = getCurrentTime().getHours();

     if (formatDate(selectedDate) === todayFormatted) {
       if (HOLIDAYS.includes(formatDate(currentDate))) {
         hoursArray = SCHEDULES.sunday.hours.concat(["21", "22", "23"]);
       } else if (selectedDay >= 1 && selectedDay <= 5) {
         hoursArray = SCHEDULES.mondayToFriday.hours.concat(["21", "22", "23"]);
       } else if (selectedDay === 6) {
         hoursArray = SCHEDULES.saturday.hours.concat(["21", "22", "23"]);
       } else if (selectedDay === 0) {
         hoursArray = SCHEDULES.sunday.hours.concat(["21", "22", "23"]);
       }
     } else {
       if (HOLIDAYS.includes(formatDate(currentDate))) {
         hoursArray = ["00", "01", "02", "03", "04", "05", "06"].concat(SCHEDULES.sunday.hours)
           .concat(["21", "22", "23"]);
       } else if (selectedDay >= 1 && selectedDay <= 5) {
         hoursArray = ["00", "01", "02", "03", "04", "05", "06"].concat(SCHEDULES.mondayToFriday
           .hours).concat(["21", "22", "23"]);
       } else if (selectedDay === 6) {
         hoursArray = ["00", "01", "02", "03", "04", "05", "06", "07"].concat(SCHEDULES.saturday
           .hours).concat(["21", "22", "23"]);
       } else if (selectedDay === 0) {
         hoursArray = ["00", "01", "02", "03", "04", "05", "06", "07", "08"].concat(SCHEDULES
           .sunday
           .hours).concat(["21", "22", "23"]);
       }

       // If current hour is >= 18, remove night hours for tomorrow
       if (currentHour >= 18 && formatDate(selectedDate) === formatDate(tomorrow)) {
         hoursArray = hoursArray.filter(hour => !(parseInt(hour) >= 0 && parseInt(hour) < 7));
       }
     }

     hourPicker.innerHTML = "<option value>heures</option>";
     hourPicker.innerHTML += hoursArray.map(hour =>
       `<option value="${hour}">${hour} heures</option>`
     ).join("");

     filterPastHours(); // Call the function to filter past hours if needed
   };
   const getMinutes = (time) => {
     const minutesPlusFive = Math.ceil(time.slice(3, 5) / 5) * 5;

     if (time.slice(3, 5) > 55) {
       return "00";
     } else if (time.slice(3, 5) <= 5) {
       return `0${minutesPlusFive}`;
     } else {
       return minutesPlusFive.toString();
     }
   };

   const instance = $("#datepicker");
   const calendar = getAppElement(".ui-datepicker-inline");
   const datePicker = getAppElement("#datepicker");
   const dateValue = getAppElement("#datevalue");
   const hourPicker = getAppElement("#heure");
   const minutePicker = getAppElement("#minute");
   const checkBox = getAppElement("#checkbox");
   const estimate = getAppElement("#estimate");
   const errorMessage = getAppElement("#error");
   let autocompleteInstances = {}; // Global object for autocomplete

   let isVisible = false;
   let isDisable = false;
   let currentDate = formatDate(today);
   let currentHour = getItemFromStorage("heure_user");
   let currentMinute = getItemFromStorage("minute_user");
   let redirectURL;
   let okDate = "";

   instance.datepicker({
     dateFormat: "dd-mm-yy",
     firstDay: 1,
     numberOfMonths: getNumberOfMonths(),
     minDate: getMinDate(),
     onSelect: (value) => {
       changeDate(value);
       toggleCalendar();
       checkAsapVisibility();
     },
     prevText: "",
     nextText: "",
     dayNamesMin: ["di", "lu", "ma", "me", "je", "ve", "sa"],
     monthNames: [
       "janvier", "février", "mars", "avril", "mai", "juin",
       "juillet", "aout", "septembre", "octobre", "novembre", "décembre"
     ]
   });

   if (getItemFromStorage("date_user") && currentDate) {
     dateValue.innerText = currentDate;
     instance.datepicker("setDate", currentDate);
   }
   if (getMinDate() === 1) currentDate = formatDate(tomorrow);
   if (currentDate === formatDate(today)) dateValue.innerText = "Aujourd'hui";

   const toggleCalendar = () => {
     const calendar = getAppElement(".ui-datepicker-inline");
     if (calendar) {
       if (!isVisible) {
         calendar.classList.add("is-active");
         instance.datepicker("refresh");
       } else {
         calendar.classList.remove("is-active");
         $(".bg-blur-date").removeClass("is--selected");
       }
       isVisible = !isVisible;
     } else {
       //console.error("Calendar element not found.");
     }
   };

   datePicker.addEventListener("click", function (e) {
     if (isVisible && e.target !== this) return;
     toggleCalendar();
   });

   function initializeAutocompleteAndListener(ids, options) {
     ids.forEach((id) => {
       const element = document.getElementById(id);
       $(element).on("paste", function (e) {
         setTimeout(() => {
           PostalVerif.call(element);
         }, 2000);
       });
       if (element) {
         const autocomplete = new google.maps.places.Autocomplete(element, options);
         autocompleteInstances[id] = autocomplete;
         google.maps.event.addListener(autocomplete, "place_changed", function () {
           handlePlaceChanged(autocomplete, id);
         });
       }
     });
   }

   const handlePlaceChanged = (autocomplete, id) => {
     const place = autocomplete.getPlace();
     if (!place) return;

     const { geometry, formatted_address } = place;
     const lat = geometry.location.lat();
     const lng = geometry.location.lng();
     const placeName = place.name ? place.name : "";
     const fullAddress = placeName ? `${placeName}, ${formatted_address}` : formatted_address;

     setItemsToStorage({
       [`${id}Lat`]: lat,
       [`${id}Lng`]: lng,
       [`place${id}`]: fullAddress
     });

     updateUrl();
     $(`#${id}`).trigger("autocompleteUpdated");
   };

   const options = {
     componentRestrictions: { country: "fr" }
   };
   initializeAutocompleteAndListener(["dpt", "end", "step0"], options);

   updateUrl();

   $(".bookingform-form").on("keyup change", function () {
     updateUrl();
   });

   const croixStep = document.querySelector(".croix-step");
   croixStep.addEventListener("click", () => {
     const step = document.querySelector("#step0");
     step.value = "";
     sessionStorage.removeItem("placestep0");
     updateUrl();
   });

   if (getItemFromStorage("date_user") && currentDate) {
     dateValue.innerText = currentDate;
     instance.datepicker("setDate", currentDate);
   }
   if (getMinDate() === 1) currentDate = formatDate(tomorrow);
   if (currentDate === formatDate(today)) dateValue.innerText = "Aujourd'hui";

   hourPicker.addEventListener('change', function () {
     if (hourPicker.value === '00' && minutePicker.value === '00') {
       minutePicker.value = '05';
     }
     updateMinuteOptions();
     filterPastHours();
     updateUrl();
     updateNightMessageDisplay();

     // Déboguer le calcul des minutes ouvrées
     const selectedDate = instance.datepicker("getDate");
     const selectedHour = hourPicker.value;
     const selectedMinute = minutePicker.value;
     const selectedTime = `${selectedHour}:${selectedMinute}`;
     const bookingDate = new Date(
       `${formatDate(selectedDate).split('-').reverse().join('-')}T${selectedTime}:00`
     );
     const currentTime = getCurrentTime();
     //console.log(`Calculating working minutes from ${currentTime} to ${bookingDate}`);
     calculateRemainingWorkingMinutes(currentTime, bookingDate);
   });

   minutePicker.addEventListener('change', function () {
     if (hourPicker.value === '00' && this.value === '00') {
       this.value = '05';
     }
     filterPastHours();
     updateUrl();
     updateNightMessageDisplay();

     // Déboguer le calcul des minutes ouvrées
     const selectedDate = instance.datepicker("getDate");
     const selectedHour = hourPicker.value;
     const selectedMinute = minutePicker.value;
     const selectedTime = `${selectedHour}:${selectedMinute}`;
     const bookingDate = new Date(
       `${formatDate(selectedDate).split('-').reverse().join('-')}T${selectedTime}:00`
     );
     const currentTime = getCurrentTime();
     //console.log(`Calculating working minutes from ${currentTime} to ${bookingDate}`);
     calculateRemainingWorkingMinutes(currentTime, bookingDate);
   });

   checkBox.addEventListener("change", (e) => {
     const dayWeek = instance.datepicker("getDate").getDay();
     if (e.target.checked) {
       const t = getCurrentTime(),
         in60Min = new Date(t.getTime() + 60 * 60 * 1000);
       isDisable = true;

       if (getMinDate() === 1) {
         changeDate(formatDate(tomorrow));

         if (dayWeek <= 4) updateTimeValues("07", "00");
         else if (dayWeek === 5) updateTimeValues("08", "00");
         else updateTimeValues("09", "00");
         updateUrl();
         updateNightMessageDisplay();
         instance.datepicker("setDate", formatDate(tomorrow));
       } else {
         changeDate(formatDate(today));
         instance.datepicker("setDate", formatDate(today));

         if (dayWeek <= 4) {
           if (formatTime(in60Min).slice(0, 2) < 7) {
             updateTimeValues("07", "00");
             updateUrl();
             updateNightMessageDisplay();
             return;
           }
         } else if (dayWeek === 5) {
           if (formatTime(in60Min).slice(0, 2) < 8) {
             updateTimeValues("08", "00");
             updateUrl();
             updateNightMessageDisplay();
             return;
           }
         } else {
           if (formatTime(in60Min).slice(0, 2) < 9) {
             updateTimeValues("09", "00");
             updateUrl();
             updateNightMessageDisplay();
             return;
           }
         }

         const hour = formatTime(in60Min).slice(0, 2);
         const minute = getMinutes(formatTime(in60Min));
         updateTimeValues(hour, minute);
         updateUrl();
         updateNightMessageDisplay();
         dateValue.innerText = "Aujourd'hui";
         instance.datepicker("setDate", formatDate(today));
       }
     } else {
       isDisable = false;
     }
   });

   $(".bookingform-form").on("keyup change", function () {
     updateUrl();
   });

   const checkAsapVisibility = () => {
     const yoloHours = getCurrentTime().getHours();
     const asapCheckboxDiv = document.getElementById(
       "w-node-fdc2d16b-5b8a-4ee8-2abc-0fc045b9ffab-45b9ff8b");
     if (yoloHours >= 20 || yoloHours < 7) {
       asapCheckboxDiv.style.display = "none";
     } else {
       asapCheckboxDiv.style.display = "flex";
     }
   };

   checkAsapVisibility();

   const updateMinuteOptions = () => {
     const hourSelected = hourPicker.value;

     minutePicker.innerHTML = "";

     for (let i = 0; i < 60; i += 5) {
       const value = i < 10 ? `0${i}` : `${i}`;
       if (!(hourSelected === '00' && i === 0)) {
         minutePicker.innerHTML += `<option value="${value}">${value} min</option>`;
       }
     }

     if (hourSelected === '00') {
       minutePicker.value = '05';
       minutePicker.disabled = false;
     } else {
       minutePicker.disabled = false;
     }
   };

   updateMinuteOptions();

   initializeSchedule();

   var queryForm = function (settings) {
     var reset = settings && settings.reset ? settings.reset : false;
     var self = window.location.toString();
     var querystring = self.split("?");
     if (querystring.length > 1) {
       var pairs = querystring[1].split("&");
       for (i in pairs) {
         var keyval = pairs[i].split("=");
         if (reset || !sessionStorage.getItem(keyval[0]))
           sessionStorage.setItem(keyval[0], decodeURIComponent(keyval[1]));
       }
     }
     var hiddenFields = document.querySelectorAll(
       "input[type=hidden], input[type=text]"
     );
     for (var i = 0; i < hiddenFields.length; i++) {
       var param = sessionStorage.getItem(hiddenFields[i].name);
       if (param)
         document.getElementsByName(hiddenFields[i].name)[0].value = param;
     }
   };

   setTimeout(function () {
     queryForm();
   }, 3000);

   $(".warning").on("keyup change", function () {
     $(".warning").removeClass("warning");
   });

   const params = window.location.search;
   const errorParam = new URLSearchParams(params);
   const errorcoded = errorParam.get("errorMessage");
   if (errorcoded && errorcoded.length >= 1) {
     $(".champs-erreur").text(errorcoded);
     $(".champs-erreur").show();
   } else {
     $(".champs-erreur").hide();
   }
   if (getCurrentTime().getHours() >= 20) {
     instance.datepicker("setDate", 1);
   }
   const removeError = (element) => {
     element.parentElement.classList.remove("warning");
     $(".champs-erreur").hide();
   };

   const PostalVerif = function () {
     const id = $(this).attr("id");
     const autocomplete = autocompleteInstances[
       id]; // Récupérez l'instance depuis la variable globale
     if (!autocomplete) return {
       valid: false,
       message: "Veuillez sélectionner votre adresse dans la liste"
     };

     const place = autocomplete.getPlace();
     if (!place) {
       return { valid: false, message: "Veuillez sélectionner votre adresse dans la liste" };
     }

     const { address_components, types } = place;

     // Logique de validation de l'adresse
     let components = {};
     address_components.forEach((component) => {
       component.types.forEach((type) => {
         components[type] = component.long_name;
       });
     });

     let adresse_valide = true;
     let type_valide = false;
     let message = "";

     if (types) {
       types.forEach((type) => {
         if (
           type === "establishment" ||
           type === "point_of_interest" ||
           type === "store"
         )
           type_valide = true;
       });
     }

     if (!components.street_number && !type_valide) {
       adresse_valide = false;
       message = "Merci d'utiliser une adresse commençant par un numéro";
     }
     if (!components.route && !type_valide) {
       adresse_valide = false;
       message = "Merci d’utiliser une adresse ou un bâtiment précis";
     }
     if (!components.locality) {
       adresse_valide = false;
       message = "Merci d’utiliser une adresse ou un bâtiment précis";
     }
     if (!components.postal_code && !type_valide) {
       adresse_valide = false;
       message = "Merci d’utiliser une adresse ou un bâtiment précis";
     }

     return { valid: adresse_valide, message: message };
   };

   const basicValidation = () => {
     const startAdr = getAppElement("#dpt");
     const endAdr = getAppElement("#end");
     const step = getAppElement("#step0");

     let errorsNumber = 0;

     const clearWarnings = () => {
       startAdr.parentElement.classList.remove("warning");
       endAdr.parentElement.classList.remove("warning");
       step.parentElement.classList.remove("warning");
       hourPicker.classList.remove("warning");
       minutePicker.classList.remove("warning");
       $(".champs-erreur").hide();
       $(".nightmessage").hide();
       $(".errormessage").hide();
       $("#estimate").removeClass("not-clickable");
     };

     clearWarnings();

     const validateAddress = (element) => {
       const result = PostalVerif.call(element);
       if (!result.valid) {
         element.parentElement.classList.add("warning");
         $(".champs-erreur").show().text(result.message);
         errorsNumber++;
       }
       return result.valid;
     };

     if (!validateAddress(startAdr)) {
       errorsNumber++;
     }
     if (!validateAddress(endAdr)) {
       errorsNumber++;
     }
     if (step.parentElement.style.display === "flex" && !validateAddress(step)) {
       errorsNumber++;
     }

     if (!startAdr.value) {
       startAdr.parentElement.classList.add("warning");
       $(".champs-erreur").show().text("Merci de remplir tous les champs");
       errorsNumber++;
     }

     if (!endAdr.value) {
       endAdr.parentElement.classList.add("warning");
       $(".champs-erreur").show().text("Merci de remplir tous les champs");
       errorsNumber++;
     }

     if (step.parentElement.style.display === "flex" && !step.value) {
       step.parentElement.classList.add("warning");
       $(".champs-erreur").show().text("Merci de remplir tous les champs");
       errorsNumber++;
     }

     if (!step.value && startAdr.value && startAdr.value === endAdr.value) {
       startAdr.parentElement.classList.add("warning");
       endAdr.parentElement.classList.add("warning");
       $(".champs-erreur").show().text("Merci de bien vouloir saisir des adresses différentes");
       errorsNumber++;
     }
     if (startAdr.value && startAdr.value === step.value) {
       startAdr.parentElement.classList.add("warning");
       step.parentElement.classList.add("warning");
       $(".champs-erreur").show().text("Merci de bien vouloir saisir des adresses différentes");
       errorsNumber++;
     }
     if (endAdr.value && endAdr.value === step.value) {
       endAdr.parentElement.classList.add("warning");
       step.parentElement.classList.add("warning");
       $(".champs-erreur").show().text("Merci de bien vouloir saisir des adresses différentes");
       errorsNumber++;
     }

     const dateNow = getCurrentTime(),
       hoursNow = dateNow.getHours(),
       minutesNow = dateNow.getMinutes();

     const inMinutsNow = hoursNow * 60 + minutesNow,
       inMinutsCurrent = parseInt(currentHour) * 60 + parseInt(currentMinute);

     const isSelectAllValues = currentDate !== null && currentHour !== "" && currentMinute !== "";
     const isToday = currentDate === formatDate(dateNow);
     const isTomorrow = currentDate === formatDate(new Date(dateNow.setDate(dateNow.getDate() +
       1)));
     const isNight = isNightHour(parseInt(currentHour, 10));
     const requiredMinutes = isNight ? 120 : 60;

     const isDepartureLessthenRequired = inMinutsNow + requiredMinutes > inMinutsCurrent;

     const isWarning = isSelectAllValues && isToday && isDepartureLessthenRequired;

     if (isWarning) {
       const selectedDate = new Date(currentDate.split('-').reverse().join('-'));
       const bookingTime = new Date(selectedDate.getFullYear(), selectedDate.getMonth(),
         selectedDate
         .getDate(), parseInt(currentHour), parseInt(currentMinute));
       const remainingMinutes = calculateRemainingWorkingMinutes(dateNow, bookingTime);

       const nextAvailableHour = isNight ? 21 :
         7; // assuming 7:00 AM or 9:00 PM is the next available time
       const minutesToAdd = requiredMinutes - remainingMinutes;
       const newBookingTime = new Date(dateNow.getTime() + minutesToAdd * 60 * 1000);
       const formattedNewBookingTime =
         `${String(newBookingTime.getHours()).padStart(2, '0')}:${String(newBookingTime.getMinutes()).padStart(2, '0')}`;

       const errorMessage = isNight ?
         `Merci de choisir un créneau après ${formattedNewBookingTime} pour nous laisser le temps de programmer la livraison` :
         `Il nous faut un petit peu plus de 60 minutes pour arriver, merci de sélectionner un créneau après ${formattedNewBookingTime}`;

       $(".champs-erreur").show().text(errorMessage);
       $("#heure").addClass("warning");
       $("#minute").addClass("warning");
       $("#estimate").addClass("not-clickable");
       errorsNumber++;
     }

     // New validation check
     const validation = validateBookingTime(currentDate, `${currentHour}:${currentMinute}`);
     if (!validation.valid) {
       const errorMessage = validation.isNight ?
         `Merci de choisir un créneau après ${validation.nextAvailableTime} pour nous laisser le temps de programmer la livraison` :
         `Il nous faut un petit peu plus de 60 minutes pour arriver, merci de sélectionner un créneau après ${validation.nextAvailableTime}`;
       $(".champs-erreur").show().text(errorMessage);
       $("#heure").addClass("warning");
       $("#minute").addClass("warning");
       $("#estimate").addClass("not-clickable");
       errorsNumber++;
     }

     // For future days beyond tomorrow, no need to validate departure time
     if (!isToday && !isTomorrow) {
       errorsNumber = 0;
       $(".champs-erreur").hide();
       $("#heure").removeClass("warning");
       $("#minute").removeClass("warning");
       $("#estimate").removeClass("not-clickable");
     }

     // Redirect URL if no errors
     if (errorsNumber === 0) {
       updateUrl();
     } else {
       // Add event listeners to remove errors when corrected
       startAdr.addEventListener('input', clearWarnings);
       endAdr.addEventListener('input', clearWarnings);
       step.addEventListener('input', clearWarnings);
       hourPicker.addEventListener('input', clearWarnings);
       minutePicker.addEventListener('input', clearWarnings);
     }
   };

   if (estimate) {
     estimate.addEventListener('click', (e) => {
       e.preventDefault();
       basicValidation();
       if ($(".warning").length === 0) {
         updateUrl();
         window.location.href = redirectURL;
       }
     });
   };
 }

 // --- FIX CHECKBOX : Relier le design Bastien à la vraie checkbox ---
document.addEventListener("DOMContentLoaded", function() {
    
    const visualCheckbox = document.querySelector(".checkbox-bastien");
    const realCheckbox = document.getElementById("checkbox");

    if (visualCheckbox && realCheckbox) {
        
        // 1. Au clic sur ton design...
        visualCheckbox.addEventListener("click", function(e) {
            // On empêche le double-clic si jamais ils sont encore liés
            e.preventDefault(); 
            
            // On inverse l'état de la vraie case (Coché <-> Pas coché)
            realCheckbox.checked = !realCheckbox.checked;
            
            // On force le script de calcul à se lancer (simulation de l'événement "change")
            realCheckbox.dispatchEvent(new Event('change'));
            
            // On gère l'aspect visuel (Le petit carré bleu)
            if (realCheckbox.checked) {
                visualCheckbox.classList.add("w--redirected-checked");
            } else {
                visualCheckbox.classList.remove("w--redirected-checked");
            }
        });

        // 2. Sécurité : Si le script décoche la case (ex: changement de date), on met à jour le visuel
        realCheckbox.addEventListener("change", function() {
            if (!this.checked) {
                visualCheckbox.classList.remove("w--redirected-checked");
            }
        });
    }
});