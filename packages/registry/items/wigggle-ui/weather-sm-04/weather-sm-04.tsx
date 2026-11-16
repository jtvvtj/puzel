"use client";

import { Label } from "@reg/shadcn/label/label";
import {
  DEFAULT_LOCATION,
  useLocation,
} from "./use-location";
import { useWeather } from "./use-weather";
import { getWeatherDescription } from "./weather-utils";
import { Widget, WidgetContent } from "@reg/wigggle-ui/widget/widget";

const date = new Date();

const currentDate = date.toLocaleDateString("en-US", {
  day: "numeric",
  month: "short",
  weekday: "short",
});

const WidgetDemo = () => {
  const { coordinates, isLoading: isLoadingLocation } = useLocation();
  const { data: weather, isLoading: isLoadingWeather } = useWeather(
    coordinates?.lat ?? DEFAULT_LOCATION.lat,
    coordinates?.lon ?? DEFAULT_LOCATION.lon
  );

  const isLoading = isLoadingLocation || isLoadingWeather;

  if (isLoading) {
    return (
      <Widget>
        <WidgetContent className="mx-auto flex-col items-center justify-center">
          <Label>
            <span className="animate-pulse">Loading...</span>
          </Label>
        </WidgetContent>
      </Widget>
    );
  }

  return (
    <Widget>
      <WidgetContent className="mx-auto flex-col items-start">
        <Label weight="medium" size="xxxxl">
          {weather?.temperature}&deg;
        </Label>
        <Label size="xxl" weight="light">
          {weather ? getWeatherDescription(weather.weatherCode) : "Sunny"}
        </Label>
        <Label weight="light">{currentDate}</Label>
      </WidgetContent>
    </Widget>
  );
};

export default WidgetDemo;

export { WidgetDemo }
